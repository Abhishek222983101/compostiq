import "server-only";
import { runBatchFine, initSim, stepSim, senseSim, signIngest, moistureOf, type SimParams, type SimState, type SimAction, decide, type Faults } from "@ciq/engine";
import { ulid } from "ulid";
import { sql } from "./db";
import { decryptSecret } from "./crypto";
import { afterIngest, handleIngest } from "./ingest";

void runBatchFine; void initSim;
const H = 3600_000;
type SimProfile = { sim: { params: SimParams; state: SimState; auto_operator?: boolean; tank_l?: number; tank_day?: string; faults?: { probe_until?: number; offline_until?: number; weight_glitch_until?: number } } };
type Cmd = { id: string; kind: "stir" | "spray"; params: Record<string, number> };

/** What the firmware would do with a command: the shared safety table decides. */
export function deviceDecide(cmd: Cmd, ctx: { water_today_l: number; tank_l: number; core_c: number | null; moisture_pct: number | null }): { ok: true } | { ok: false; reason: string } {
  const d = decide({ lid: "closed", estop: false, tank_l: ctx.tank_l, water_today_l: ctx.water_today_l, core_c: ctx.core_c, moisture_pct: ctx.moisture_pct, online: true, running: null, motor_ma: 800, stall_ma: 2500, stall_ms: 0 }, cmd.kind === "spray" ? { kind: "spray", ml: Number(cmd.params.ml ?? 0) } : { kind: "stir", secs: Number(cmd.params.secs ?? 0) });
  return d.allow ? { ok: true } : { ok: false, reason: d.reason };
}

async function tickUnit(code: string, nowMs: number): Promise<number> {
  const db = sql();
  const [u] = (await db`
    update units set ticked_at = now() where code = ${code} and kind = 'simulated' and (ticked_at is null or ticked_at < now() - interval '25 seconds')
    returning code, last_seq, interval_s, profile, secret_enc`) as { code: string; last_seq: number; interval_s: number; profile: SimProfile & Record<string, unknown>; secret_enc: Buffer }[];
  if (!u?.profile?.sim?.state || !u.secret_enc) return 0;
  const sim = u.profile.sim;
  const f = sim.faults ?? {};
  if (f.offline_until && f.offline_until > nowMs) return 0; // unit "offline": sends nothing
  let s = sim.state; const p = sim.params;
  if (nowMs - s.ms > 7 * 24 * H) s = { ...s, ms: nowMs - 7 * 24 * H };
  const [batch] = (await db`select code, opened_at from batches where unit = ${code} and stage in ('active','curing','ready') order by opened_at desc limit 1`) as { code: string; opened_at: string }[];
  if (!batch) return 0;
  const secret = decryptSecret(u.secret_enc);
  let seq = Number(u.last_seq);
  let tank = sim.tank_l ?? 5;
  const day = new Date(nowMs).toISOString().slice(0, 10);
  if (sim.tank_day !== day) { tank = 5; sim.tank_day = day; }
  const [wt] = (await db`select coalesce(sum((payload->>'ml')::float8), 0) / 1000 as l from batch_events where batch = ${batch.code} and type = 'spray_done' and ts > now() - interval '24 hours'`) as { l: number }[];
  let waterToday = Number(wt?.l ?? 0);
  // Commands the server delivered in an earlier tick's last response but the unit has not executed yet.
  let pending: Cmd[] = (await db`select id, kind, params from commands where unit = ${code} and status = 'sent' and expires_at > now() order by created_at`) as Cmd[];
  let sent = 0;
  const interval = u.interval_s * 1000;
  // A long idle gap means a big backlog: widen the step (up to the 10 min physics limit) so one visit catches up inside the time budget.
  const backlogMin = Math.max(0, (nowMs - s.ms) / 60_000);
  const step = Math.min(10, Math.max(1, Math.round(interval / 60_000), Math.ceil(backlogMin / 600)));
  const t0 = Date.now();

  type Out = { seq: number; ts: number; t_core: number | null; t_amb: number | null; moist_raw: number; weight_raw: number; lid: "closed" };
  let out: Out[] = []; let events: { seq: number; ts: number; type: string; data: Record<string, string | number | boolean | null> }[] = [];
  const flush = async () => {
    if (!out.length) return;
    const body = JSON.stringify({ unit: code, fw: "sim-0.1", seq_from: out[0]!.seq, seq_to: out[out.length - 1]!.seq, readings: out, events });
    const ts = Math.floor(nowMs / 1000);
    const r = await handleIngest(body, { unit: code, ts, sig: await signIngest(secret, code, ts, body) }, { ip: "simulator" }, nowMs);
    if (r.status !== 200) { console.error("sim ingest", code, r.status, r.body); out = []; events = []; throw new Error(`ingest ${r.status}`); }
    pending = pending.concat(((r.body.commands as Cmd[]) ?? []));
    sent += out.length; out = []; events = [];
    await db`update units set ticked_at = now() where code = ${code}`; // heartbeat: a slow catch-up must not be claimed again by a second tick
  };
  const dueSteps = Math.floor((nowMs - s.ms) / (step * 60_000));
  for (let i = 0; i < Math.min(dueSteps, 1000); i++) {
    if (Date.now() - t0 > 35_000) break; // stay inside the function limit; the rest is caught up by the next visit
    let act: SimAction = {};
    const hourStart = Math.floor(s.ms / H) !== Math.floor((s.ms + step * 60_000) / H);
    if (hourStart && sim.auto_operator) {
      const hrs = (s.ms / H) | 0;
      const m = moistureOf(s);
      if (hrs % (s.T >= 45 ? 12 : 24) === 0) await queueCmd(code, batch.code, "stir", { secs: 120 }, "operator:sim");
      if (hrs % 6 === 5 && m < 49.5 && s.T < 65) { const w = Math.min(1.5, ((s.dry_kg + s.water_kg) * (0.55 - m / 100)) / 0.45); await queueCmd(code, batch.code, "spray", { ml: Math.round(w * 1000) }, "operator:sim"); }
      if (hrs % 6 === 5 && m > 62) act = { ...act, dry_kg: Math.min(1.5, ((s.dry_kg + s.water_kg) * (m / 100 - 0.55)) / 0.45), stir: true };
    }
    // execute commands the server delivered in a previous ingest response
    for (const c of pending.splice(0)) {
      const d = deviceDecide(c, { water_today_l: waterToday, tank_l: tank, core_c: s.T, moisture_pct: moistureOf(s) });
      const evSeq = Math.max(seq + 1, out.length ? out[out.length - 1]!.seq : seq + 1);
      if (!d.ok) { events.push({ seq: evSeq, ts: Math.floor(s.ms / 1000), type: "cmd_refused", data: { id: c.id, reason: d.reason } }); continue; }
      if (c.kind === "spray") { const l = Number(c.params.ml) / 1000; act = { ...act, water_l: (act.water_l ?? 0) + l }; waterToday += l; tank -= l; events.push({ seq: evSeq, ts: Math.floor(s.ms / 1000), type: "cmd_done", data: { id: c.id, kind: "spray", ml: Number(c.params.ml) } }); }
      else { act = { ...act, stir: true }; events.push({ seq: evSeq, ts: Math.floor(s.ms / 1000), type: "cmd_done", data: { id: c.id, kind: "stir", secs: Number(c.params.secs) } }); }
    }
    s = stepSim(p, s, step, act);
    const faults: Faults = {};
    if (f.probe_until && s.ms < f.probe_until) faults.probe_disconnect = true;
    if (f.weight_glitch_until && s.ms < f.weight_glitch_until) faults.weight_glitch = 900_000;
    const sense = senseSim(p, s, faults);
    seq++;
    out.push({ seq, ts: Math.floor(s.ms / 1000), t_core: sense.t_core, t_amb: sense.t_amb, moist_raw: sense.moist_raw, weight_raw: sense.weight_raw, lid: "closed" });
    if (out.length >= 100) await flush();
  }
  // events must reference a reading seq inside this body; clamp
  if (out.length) events = events.map((e) => ({ ...e, seq: Math.min(Math.max(e.seq, out[0]!.seq), out[out.length - 1]!.seq) }));
  await flush();
  // one more empty-ish round trip is not needed: pending commands are delivered with the next tick's first ingest
  await db`update units set profile = jsonb_set(profile, '{sim}', ${JSON.stringify({ ...sim, state: s, tank_l: tank, tank_day: sim.tank_day })}::jsonb) where code = ${code}`;
  if (sent) await afterIngest(code);
  return sent;
}

async function queueCmd(unit: string, batch: string, kind: "stir" | "spray", params: Record<string, number>, by: string) {
  await sql()`insert into commands (id, unit, batch, kind, params, requested_by, expires_at) values (${ulid()}, ${unit}, ${batch}, ${kind}, ${JSON.stringify(params)}::jsonb, ${by}, now() + (select make_interval(secs => greatest(600, 2 * interval_s + 120)) from units where code = ${unit}))`;
}

/** Brings every simulated unit up to now through the same signed ingest path a real unit uses. Safe to call often: each unit is claimed for 25 s at a time. */
export async function tickSim(nowMs = Date.now()): Promise<{ unit: string; readings: number }[]> {
  const units = (await sql()`select code from units where kind = 'simulated' order by code`) as { code: string }[];
  const res: { unit: string; readings: number }[] = [];
  await Promise.all(units.map(async (u) => { try { res.push({ unit: u.code, readings: await tickUnit(u.code, nowMs) }); } catch (e) { console.error("tick", u.code, e); res.push({ unit: u.code, readings: -1 }); } }));
  return res;
}
