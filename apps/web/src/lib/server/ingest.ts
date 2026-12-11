import "server-only";
import { DEFAULT_CAL, IngestBody, calibrateReading, canonical, sha256Hex, verifyIngest, type Calibration } from "@ciq/engine";
import { sql } from "./db";
import { decryptSecret } from "./crypto";
import { appendEvent } from "./chain-db";
import { recomputeBatch, syncAnomalies } from "./state";
import { finalizeCorrections } from "./corrections";

const r2 = (n: number) => Math.round(n * 100) / 100;
export const MAX_BODY = 64 * 1024;
export type IngestResult = { status: number; body: Record<string, unknown> };
type Head = { unit: string | null; ts: number; sig: string | null };

/** `authed` = the signature already verified. Only then may the request touch the unit's displayed health: anyone on the internet can send a bad signature claiming to be PWI-A, and that must not flag it. */
async function quarantine(unit: string | null, reason: string, detail: string, raw: string, headers: Record<string, string>, authed = false) {
  const db = sql();
  await db`insert into quarantine (unit, reason, detail, raw_body, headers) values (${unit}, ${reason}, ${detail.slice(0, 300)}, ${raw.slice(0, 8192)}, ${JSON.stringify(headers)}::jsonb)`;
  if (authed && unit && /^[A-Z]{3}-[A-Z]$/.test(unit)) {
    const known = (await db`select 1 from units where code = ${unit}`).length > 0;
    if (known) {
      const open = await db`select 1 from anomalies where unit = ${unit} and code = 'INGEST_REJECTED' and closed_at is null and opened_at > now() - interval '10 minutes'`;
      if (!open.length) await db`insert into anomalies (unit, code, severity, detail, suggested) values (${unit}, 'INGEST_REJECTED', 'warn', ${JSON.stringify({ reason })}::jsonb, 'A correctly signed request from this unit was set aside (replay, gap or malformed body). The unit should resend from the expected sequence.')`;
    }
  }
}

async function loadCalibration(unit: string): Promise<Calibration> {
  const rows = (await sql()`select distinct on (sensor) sensor, model, params from calibrations where unit = ${unit} order by sensor, valid_from desc`) as { sensor: string; model: string; params: Record<string, number | number[]> }[];
  const cal: Calibration = structuredClone(DEFAULT_CAL);
  for (const r of rows) {
    if (r.sensor === "moisture") cal.moisture = { model: r.model as "linear" | "quadratic", coeffs: r.params.coeffs as number[] };
    if (r.sensor === "load") cal.load = { offset: Number(r.params.offset), scale: Number(r.params.scale) };
    if (r.sensor === "temp_core") cal.temp_core_offset = Number(r.params.offset);
    if (r.sensor === "temp_amb") cal.temp_amb_offset = Number(r.params.offset);
  }
  return cal;
}

const stat = (xs: number[]) => (xs.length ? { min: r2(Math.min(...xs)), max: r2(Math.max(...xs)), mean: r2(xs.reduce((a, b) => a + b, 0) / xs.length) } : null);

/** One `readings_hour` event per completed hour: min/max/mean plus the SHA-256 of that hour's raw rows, so the passport commits to the data. */
export async function closeHours(batch: string, unit: string, nowMs = Date.now()) {
  const db = sql();
  const [last] = (await db`select max((payload->>'hour')::timestamptz) as h from batch_events where batch = ${batch} and type = 'readings_hour'`) as { h: string | null }[];
  const [first] = (await db`select min(ts) as t from readings where batch = ${batch}`) as { t: string | null }[];
  if (!first?.t) return 0;
  let h = last?.h ? new Date(last.h).getTime() + 3600_000 : Math.floor(new Date(first.t).getTime() / 3600_000) * 3600_000;
  const stop = Math.floor(nowMs / 3600_000) * 3600_000; // current hour is still open
  let n = 0;
  while (h < stop && n < 48) {
    const rows = (await db`select seq, to_char(ts at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as ts, t_core, t_amb, moist_raw, weight_g from readings where batch = ${batch} and unit = ${unit} and ts >= ${new Date(h).toISOString()}::timestamptz and ts < ${new Date(h + 3600_000).toISOString()}::timestamptz order by seq`) as Record<string, unknown>[];
    if (rows.length) {
      const nums = (k: string) => rows.map((r) => r[k]).filter((v): v is number => typeof v === "number");
      await appendEvent(batch, { type: "readings_hour", actor: `unit:${unit}`, ts: new Date(h + 3600_000).toISOString(), payload: { hour: new Date(h).toISOString(), n: rows.length, t_core: stat(nums("t_core")), t_amb: stat(nums("t_amb")), weight_g: stat(nums("weight_g")), raw_sha256: await sha256Hex(canonical(rows)) } });
      n++;
    }
    h += 3600_000;
  }
  return n;
}

/** The whole device path. Same function serves the HTTP route and the in-process simulator. */
export async function handleIngest(rawBody: string, head: Head, headers: Record<string, string> = {}, nowMs = Date.now()): Promise<IngestResult> {
  const db = sql();
  if (rawBody.length > MAX_BODY) { await quarantine(head.unit, "too_large", `body ${rawBody.length} bytes`, "", headers); return { status: 413, body: { error: "Body too large." } }; }
  if (!head.unit || !/^[A-Z]{3}-[A-Z]$/.test(head.unit) || !head.sig || !Number.isFinite(head.ts)) { await quarantine(head.unit, "malformed", "missing or invalid auth headers", rawBody, headers); return { status: 401, body: { error: "Unauthorised." } }; }
  const [u] = (await db`select code, society, kind, last_seq, secret_enc, interval_s from units where code = ${head.unit}`) as { code: string; society: string; kind: string; last_seq: number; secret_enc: Buffer | null; interval_s: number }[];
  if (!u || !u.secret_enc) { await quarantine(head.unit, "unknown_unit", "no such unit", rawBody, headers); return { status: 401, body: { error: "Unauthorised." } }; }
  const v = await verifyIngest(decryptSecret(u.secret_enc), u.code, head.ts, rawBody, head.sig, Math.floor(nowMs / 1000));
  if (!v.ok) { await quarantine(u.code, v.reason, v.reason === "ts_window" ? "timestamp outside ±300 s" : "signature mismatch", rawBody, headers); return { status: 401, body: { error: "Unauthorised." } }; }

  let json: unknown;
  try { json = JSON.parse(rawBody); } catch { await quarantine(u.code, "malformed", "not JSON", rawBody, headers, true); return { status: 400, body: { error: "Body is not valid JSON." } }; }
  const parsed = IngestBody.safeParse(json);
  if (!parsed.success || parsed.data.unit !== u.code) { await quarantine(u.code, "malformed", parsed.success ? "unit mismatch" : parsed.error.issues[0]?.message ?? "schema", rawBody, headers, true); return { status: 400, body: { error: "Body does not match the ingest contract." } }; }
  const b = parsed.data;

  const expected = Number(u.last_seq) + 1;
  if (b.seq_to < expected) { await quarantine(u.code, "replay", `seq ${b.seq_from}-${b.seq_to} already stored`, rawBody, headers, true); return { status: 409, body: { error: "replay", expected_seq: expected } }; }
  if (b.seq_from !== expected) { await quarantine(u.code, "gap", `got ${b.seq_from}, expected ${expected}`, rawBody, headers, true); return { status: 409, body: { error: "gap", expected_seq: expected } }; }

  const [batchRow] = (await db`select code from batches where unit = ${u.code} and stage in ('active','curing','ready') order by opened_at desc limit 1`) as { code: string }[];
  const batch = batchRow?.code ?? null;
  const cal = await loadCalibration(u.code);
  const rows = b.readings.map((r) => { const c = calibrateReading(r, cal); return { seq: r.seq, ts: new Date(Math.min(r.ts * 1000, nowMs + 5 * 60_000)).toISOString(), t_core: c.t_core === null ? null : r2(c.t_core), t_amb: c.t_amb === null ? null : r2(c.t_amb), moist_raw: r.moist_raw, moist_pct: c.moist_pct, weight_g: c.weight_g, motor_ma: r.motor_ma ?? null, lid: r.lid, flags: c.flags }; });
  const stored = await db`
    with upd as (update units set last_seq = ${b.seq_to}, last_seen_at = now(), fw_version = ${b.fw}, status = 'online' where code = ${u.code} and last_seq = ${expected - 1} returning code)
    insert into readings (unit, seq, ts, t_core, t_amb, moist_raw, moist_pct, weight_g, motor_ma, lid, batch, flags)
    select ${u.code}, x.seq, x.ts::timestamptz, x.t_core, x.t_amb, x.moist_raw, x.moist_pct, x.weight_g, x.motor_ma, x.lid, ${batch}, coalesce(x.flags, '{}')
    from upd, jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) as x(seq bigint, ts text, t_core double precision, t_amb double precision, moist_raw int, moist_pct double precision, weight_g int, motor_ma int, lid text, flags text[])
    returning seq`;
  if (stored.length !== rows.length) return { status: 409, body: { error: "gap", expected_seq: Number((await db`select last_seq from units where code = ${u.code}`)[0]?.last_seq) + 1 } };

  if (batch) for (const e of b.events) await applyDeviceEvent(batch, u.code, e);
  const [anyBatchEvent] = [batch];
  if (anyBatchEvent) await closeHours(batch!, u.code, nowMs);
  await db`update commands set status = 'expired' where unit = ${u.code} and status in ('queued','sent') and expires_at < now()`;
  const cmds = (await db`update commands set status = 'sent', sent_at = now() where unit = ${u.code} and status = 'queued' and expires_at >= now() returning id, kind, params`) as { id: string; kind: string; params: Record<string, unknown> }[];
  return { status: 200, body: { ok: true, last_seq: b.seq_to, commands: cmds, server_ts: Math.floor(nowMs / 1000) } };
}

async function applyDeviceEvent(batch: string, unit: string, e: { type: string; data: Record<string, string | number | boolean | null> }) {
  const db = sql();
  const id = typeof e.data.id === "string" ? e.data.id : null;
  const actor = `unit:${unit}`;
  if (e.type === "cmd_started" && id) await db`update commands set status = 'started' where id = ${id} and unit = ${unit}`;
  else if (e.type === "cmd_done" && id) {
    await db`update commands set status = 'done', done_at = now() where id = ${id} and unit = ${unit}`;
    if (e.data.kind === "spray") await appendEvent(batch, { type: "spray_done", actor, payload: { cmd_id: id, ml: Number(e.data.ml ?? 0) } });
    else await appendEvent(batch, { type: "stir_done", actor, payload: { cmd_id: id, secs: Number(e.data.secs ?? 0), trigger: "command" } });
  } else if (e.type === "cmd_refused" && id) {
    const reason = String(e.data.reason ?? "refused").slice(0, 80);
    await db`update commands set status = 'refused', refused_reason = ${reason}, done_at = now() where id = ${id} and unit = ${unit}`;
    await appendEvent(batch, { type: "cmd_refused", actor, payload: { cmd_id: id, reason } });
  } else if (e.type === "fault") await appendEvent(batch, { type: "fault", actor, payload: { code: String(e.data.code ?? "unknown").slice(0, 40) } });
  else if (e.type === "boot") await appendEvent(batch, { type: "device_boot", actor, payload: { reason: String(e.data.reason ?? "power_on").slice(0, 40) } });
  else if (e.type === "stir_manual") await appendEvent(batch, { type: "stir_manual", actor: "operator:manual", payload: { secs: Number(e.data.secs ?? 0) } });
  else if (e.type === "intake") await appendEvent(batch, { type: "intake", actor, payload: { weight_g: Number(e.data.weight_g ?? 0) } });
}

/** After ingest, refresh cached engine state (at most every 60 s per batch) and anomalies. Best-effort: never fails the device's request. */
export async function afterIngest(unit: string) {
  try {
    const [b] = (await sql()`select code, state_at from batches where unit = ${unit} and stage in ('active','curing','ready') order by opened_at desc limit 1`) as { code: string; state_at: string | null }[];
    if (b && (!b.state_at || Date.now() - new Date(b.state_at).getTime() > 60_000)) await recomputeBatch(b.code);
    if (b) await finalizeCorrections(b.code);
    await syncAnomalies(unit);
  } catch (e) { console.error("afterIngest", e); }
}
