/* Seeds Neon with 2 demo societies, 6 units, finished and active batches with valid passport chains, buyers and listings.
   Usage: pnpm db:seed [--reset]    (reset truncates every table first; the append-only triggers do not block TRUNCATE)
   Everything here is simulated or demo data and is labelled so in the app. */
import { neon } from "@neondatabase/serverless";
import { ulid } from "ulid";
import {
  DEFAULT_CAL, GENESIS, calibrateReading, canonical, defaultParams, detectPhase, estimateMaturity, germinationIndex, hashEvent, runBatchFine, senseSim, sha256Hex,
  type ChainEvent, type Faults, type SimParams, type Sample,
} from "@ciq/engine";
import societies from "../src/content/data/societies.json" with { type: "json" };
import { encryptSecret, fingerprint, newSecret, toBytea } from "../src/lib/server/crypto";
import { recomputeBatch, syncAnomalies } from "../src/lib/server/state";

const sql = neon((process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL)!);
const H = 3600_000;
const NOW = Date.now();
const reset = process.argv.includes("--reset");

if (reset) {
  await sql.query("truncate audit_log, drills, estimates, orders, listings, buyers, bags, inspection_photos, inspections, anomalies, corrections, commands, quarantine, batch_events, readings, batches, calibrations, units, societies restart identity cascade");
  console.log("reset: all tables truncated");
} else if ((await sql.query("select 1 from societies limit 1")).length) {
  console.log("already seeded (use --reset to rebuild)");
  process.exit(0);
}

for (const s of societies.societies) await sql.query("insert into societies (code,name,ward,lat,lng,bwg_status,demo) values ($1,$2,$3,$4,$5,$6,true)", [s.code, s.name, s.ward, s.lat, s.lng, s.bwg_status]);
for (const b of societies.buyers) await sql.query("insert into buyers (id,name,kind,lat,lng,min_kg,max_kg,grades,reliability,demo) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,true)", [b.id, b.name, b.kind, b.lat, b.lng, b.min_kg, b.max_kg, b.grades, b.reliability]);

type Plan = {
  code: string; startAgoH: number; hours: number; finished?: { gi: { seeds: number; germ_sample: number; germ_control: number; root_sample_mm: number; root_control_mm: number }; reuse: boolean; sold?: { buyer: string; g: number } };
  params?: Partial<SimParams>; operator?: boolean; faultWindow?: [number, number]; source: string; stage: "active" | "curing" | "ready" | "harvested" | "packaged";
};
type UnitPlan = { code: string; society: string; label: string; kind: "real" | "simulated"; interval_s: number; autoOperator: boolean; batches: Plan[]; seed: number };

const gi1 = { seeds: 10, germ_sample: 10, germ_control: 10, root_sample_mm: 46, root_control_mm: 54 };
const gi2 = { seeds: 10, germ_sample: 9, germ_control: 10, root_sample_mm: 50, root_control_mm: 54 };

const UNITS: UnitPlan[] = [
  { code: "PWI-A", society: "PWI", label: "Powai A · wing A kitchens", kind: "simulated", interval_s: 60, autoOperator: true, seed: 11, batches: [
    { code: "PWI-A-0041", startAgoH: 26 * 24 + 8, hours: 25 * 24, source: "Wing A", stage: "packaged", finished: { gi: gi1, reuse: true, sold: { buyer: "buy-1", g: 1500 } } },
    { code: "PWI-A-0042", startAgoH: 9 * 24 + 5, hours: 9 * 24 + 5, source: "Wing A", stage: "active", params: { seed: 12, q0: 0.46 } },
  ] },
  { code: "PWI-B", society: "PWI", label: "Powai B · wing B kitchens", kind: "simulated", interval_s: 600, autoOperator: false, seed: 21, batches: [
    { code: "PWI-B-0007", startAgoH: 3 * 24 + 2, hours: 3 * 24 + 2, source: "Wing B", stage: "active", operator: false, params: { seed: 22, start_moisture: 0.5, q0: 0.46 } },
  ] },
  { code: "PWI-C", society: "PWI", label: "Powai C · club house", kind: "simulated", interval_s: 600, autoOperator: true, seed: 31, batches: [
    { code: "PWI-C-0012", startAgoH: 13 * 24 + 3, hours: 13 * 24 + 3, source: "Club house", stage: "active", params: { seed: 32, q0: 0.47 } },
  ] },
  { code: "GKP-A", society: "GKP", label: "Ghatkopar A · tower 1", kind: "simulated", interval_s: 600, autoOperator: true, seed: 41, batches: [
    { code: "GKP-A-0005", startAgoH: 4 * 24 + 6, hours: 4 * 24 + 6, source: "Tower 1", stage: "active", params: { seed: 42, stall: true, q0: 0.46 } },
  ] },
  { code: "GKP-B", society: "GKP", label: "Ghatkopar B · tower 2", kind: "simulated", interval_s: 600, autoOperator: true, seed: 51, batches: [
    { code: "GKP-B-0003", startAgoH: 52 * 24, hours: 25 * 24, source: "Tower 2", stage: "packaged", params: { seed: 52, tau_h: 15 }, finished: { gi: gi2, reuse: false, sold: { buyer: "buy-5", g: 1000 } } },
    { code: "GKP-B-0004", startAgoH: 24 * 24 + 4, hours: 24 * 24 + 4, source: "Tower 2", stage: "curing", params: { seed: 53, tau_h: 15 } },
  ] },
  { code: "GKP-C", society: "GKP", label: "Ghatkopar C · garden", kind: "simulated", interval_s: 600, autoOperator: true, seed: 61, batches: [
    { code: "GKP-C-0009", startAgoH: 6 * 24 + 1, hours: 6 * 24 + 1, source: "Garden waste", stage: "active", params: { seed: 62 }, faultWindow: [40 * 6, 44 * 6] },
  ] },
];

await sql.query("alter table batches disable trigger batches_head_forward"); // seed sets heads directly; re-enabled at the end
const insertRows = async (table: string, cols: string[], types: string[], rows: unknown[][], chunk = 400) => {
  for (let i = 0; i < rows.length; i += chunk) {
    const part = rows.slice(i, i + chunk).map((r) => Object.fromEntries(cols.map((c, k) => [c, r[k]])));
    const spec = cols.map((c, k) => `${c} ${types[k]}`).join(", ");
    await sql.query(`insert into ${table} (${cols.join(",")}) select ${cols.map((c) => `x.${c}`).join(",")} from jsonb_to_recordset($1::jsonb) as x(${spec})`, [JSON.stringify(part)]);
  }
};
const iso = (ms: number) => new Date(ms).toISOString();
const r2 = (n: number) => Math.round(n * 100) / 100;
const stat = (xs: number[]) => (xs.length ? { min: r2(Math.min(...xs)), max: r2(Math.max(...xs)), mean: r2(xs.reduce((a, b) => a + b, 0) / xs.length) } : null);

for (const u of UNITS) {
  const secret = newSecret();
  const profile = { sim: { auto_operator: u.autoOperator }, caps: { water_per_cycle_l: 1.5, water_per_day_l: 3 } };
  await sql.query("insert into units (code,society,kind,label,fw_version,interval_s,profile,secret_enc,secret_fp,status) values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::bytea,$9,'offline')", [u.code, u.society, u.kind, u.label, "sim-0.1", u.interval_s, JSON.stringify(profile), toBytea(encryptSecret(secret)), fingerprint(secret)]);
  let seq = 0;
  let lastState: unknown = null, lastParams: SimParams | null = null;

  for (const plan of u.batches) {
    const startMs = NOW - plan.startAgoH * H;
    const p = defaultParams(plan.params?.seed ?? u.seed, startMs, plan.params);
    const faults = (i: number): Faults => (plan.faultWindow && i >= plan.faultWindow[0] && i < plan.faultWindow[1] ? { probe_disconnect: true } : {});
    const steps = runBatchFine(p, plan.hours, { operator: plan.operator !== false, faults });
    const rows: unknown[][] = [];
    const samples: Sample[] = [];
    const rawByHour = new Map<number, Record<string, unknown>[]>();
    steps.forEach((st, i) => {
      seq++;
      const sense = senseSim(p, st.s, faults(i));
      const cal = calibrateReading({ seq, ts: Math.round(st.s.ms / 1000), t_core: sense.t_core, t_amb: sense.t_amb, moist_raw: sense.moist_raw, weight_raw: sense.weight_raw, lid: "closed" }, DEFAULT_CAL);
      const row = { seq, ts: iso(st.s.ms), t_core: cal.t_core === null ? null : r2(cal.t_core), t_amb: cal.t_amb === null ? null : r2(cal.t_amb), moist_raw: sense.moist_raw, moist_pct: cal.moist_pct, weight_g: cal.weight_g, flags: cal.flags };
      rows.push([u.code, row.seq, row.ts, row.t_core, row.t_amb, row.moist_raw, row.moist_pct, row.weight_g, "closed", plan.code, row.flags]);
      samples.push({ ts: st.s.ms, core: row.t_core, amb: row.t_amb, moist: row.moist_pct });
      const hb = Math.floor(st.s.ms / H) * H;
      (rawByHour.get(hb) ?? rawByHour.set(hb, []).get(hb)!).push({ seq: row.seq, ts: row.ts, t_core: row.t_core, t_amb: row.t_amb, moist_raw: row.moist_raw, weight_g: row.weight_g });
    });
    const lastTs = steps[steps.length - 1]!.s.ms;

    // ----- batch row first (readings reference it) -----
    const startMass = Math.round(steps[0]!.s.dry_kg * 1000 + steps[0]!.s.water_kg * 1000);
    await sql.query("insert into batches (code,society,unit,stage,source,start_mass_g,opened_at,sim) values ($1,$2,$3,'active',$4,$5,$6,true)", [plan.code, u.society, u.code, plan.source, startMass, iso(startMs)]);
    await insertRows("readings", ["unit", "seq", "ts", "t_core", "t_amb", "moist_raw", "moist_pct", "weight_g", "lid", "batch", "flags"], ["text", "bigint", "timestamptz", "double precision", "double precision", "int", "double precision", "int", "text", "text", "text[]"], rows);

    // ----- events -----
    type Ev = Omit<ChainEvent, "batch" | "seq">;
    const evs: Ev[] = [];
    const OP = "operator:u-operator";
    evs.push({ ts: iso(startMs), type: "batch_opened", actor: OP, payload: { unit: u.code, society: u.society, source: plan.source, simulated: true } });
    const thirds = [0.4, 0.35, 0.25];
    thirds.forEach((f, k) => evs.push({ ts: iso(startMs + (k * 4 + 0.5) * H), type: "intake", actor: `unit:${u.code}`, payload: { weight_g: Math.round(startMass * f), source: plan.source } }));
    evs.push({ ts: iso(startMs + 10 * H), type: "intake_closed", actor: OP, payload: { start_mass_g: startMass } });

    const closedUpTo = plan.finished ? Math.floor(lastTs / H) * H + H : Math.floor(lastTs / H) * H;
    for (const hb of [...rawByHour.keys()].sort((a, b) => a - b)) {
      if (hb + H > closedUpTo) continue;
      const raw = rawByHour.get(hb)!;
      const nums = (k: string) => raw.map((r) => r[k]).filter((v): v is number => typeof v === "number");
      evs.push({ ts: iso(hb + H), type: "readings_hour", actor: `unit:${u.code}`, payload: { hour: iso(hb), n: raw.length, t_core: stat(nums("t_core")), t_amb: stat(nums("t_amb")), weight_g: stat(nums("weight_g")), raw_sha256: await sha256Hex(canonical(raw)) } });
    }
    // operator actions -> commands, events, corrections
    const cmdRows: unknown[][] = [], corrRows: unknown[][] = [];
    steps.forEach((st, i) => {
      for (const a of st.acts) {
        if (a.water_l) {
          const cid = ulid(a.at), before = steps[Math.max(0, i - 1)]!.s; const after = steps[Math.min(steps.length - 1, i + 6)]!.s;
          const mb = r2((before.water_kg / (before.water_kg + before.dry_kg)) * 100), ma = r2((after.water_kg / (after.water_kg + after.dry_kg)) * 100);
          const ml = Math.round(a.water_l * 1000);
          cmdRows.push([cid, u.code, plan.code, "spray", { ml }, "done", OP, iso(a.at), iso(a.at + 60_000), iso(a.at + 600_000)]);
          evs.push({ ts: iso(a.at + 30_000), type: "spray_done", actor: `unit:${u.code}`, payload: { cmd_id: cid, ml } });
          const outcome = ma - mb >= 2 ? "improved" : ma - mb > 0.3 ? "no_change" : "worse";
          evs.push({ ts: iso(a.at + 3600_000), type: "correction", actor: "engine", payload: { kind: "water", before: { moisture_pct: mb }, action: { ml }, after: { moisture_pct: ma }, outcome } });
          corrRows.push([ulid(a.at + 1), plan.code, "water", { amount: a.water_l, unit: "L", formula: "W = M × (t − m) / (1 − t)" }, cid, { moisture_pct: mb }, { moisture_pct: ma }, outcome, iso(a.at), iso(a.at + 3600_000), OP]);
        }
        if (a.dry_kg) evs.push({ ts: iso(a.at + 20_000), type: "dry_added", actor: OP, payload: { kg: r2(a.dry_kg) } });
        if (a.greens_kg) evs.push({ ts: iso(a.at + 20_000), type: "greens_added", actor: OP, payload: { kg: a.greens_kg } });
        if (a.stir) { const cid = ulid(a.at + 2); cmdRows.push([cid, u.code, plan.code, "stir", { secs: 120 }, "done", OP, iso(a.at), iso(a.at + 130_000), iso(a.at + 600_000)]); evs.push({ ts: iso(a.at + 125_000), type: "stir_done", actor: `unit:${u.code}`, payload: { cmd_id: cid, secs: 120, trigger: "operator_approved" } }); }
      }
    });
    if (plan.faultWindow) { const t = steps[plan.faultWindow[0]]!.s.ms; evs.push({ ts: iso(t), type: "fault", actor: `unit:${u.code}`, payload: { code: "TEMP_SENTINEL" } }); evs.push({ ts: iso(steps[plan.faultWindow[1]]!.s.ms), type: "fault", actor: `unit:${u.code}`, payload: { code: "TEMP_SENTINEL_CLEARED" } }); await sql.query("insert into anomalies (unit,batch,code,severity,detail,suggested,opened_at,closed_at,verdict) values ($1,$2,'TEMP_SENTINEL','risk','{}'::jsonb,'A probe read -127 °C (disconnected). Probe re-seated, readings normal again.',$3,$4,'true')", [u.code, plan.code, iso(t), iso(steps[plan.faultWindow[1]]!.s.ms)]); }
    // daily estimates and the stage change to curing
    let curingAt: number | null = null;
    for (let d = 2; d * 24 <= Math.floor(plan.hours); d++) {
      const upto = Math.min(steps.length, d * 24 * 6);
      const sub = samples.slice(0, upto), ph = detectPhase(sub), t = steps[upto - 1]!.s.ms;
      const est = estimateMaturity({ samples: sub, phase: ph, now_ms: t, start_mass_g: startMass, mass_now_g: Math.round((steps[upto - 1]!.s.dry_kg + steps[upto - 1]!.s.water_kg) * 1000) });
      evs.push({ ts: iso(t + 60_000), type: "estimate", actor: "engine", payload: { kind: "estimate", model_version: est.model_version, phase: est.phase, days_to_ready: est.days_to_ready, progress: est.progress, reasons: est.reasons.slice(0, 3) } });
      if (curingAt === null && ph.phase === "curing") curingAt = t + 120_000;
    }
    let stage: Plan["stage"] = "active"; let finalG: number | null = null; let harvestedAt: string | null = null; let grade: string | null = null;
    const wantsCuring = plan.stage !== "active";
    if (wantsCuring && curingAt !== null) { evs.push({ ts: iso(curingAt), type: "stage_changed", actor: OP, payload: { from: "active", to: "curing" } }); stage = "curing"; }
    const bagRows: unknown[][] = [];
    if (plan.finished) {
      const f = plan.finished, gi = germinationIndex(f.gi)!;
      const tI = lastTs - 3 * H, last = steps[steps.length - 1]!.s;
      const inspId = ulid(tI);
      await sql.query("insert into inspections (id,batch,by_user,checklist,germination,result,notes,gi,created_at) values ($1,$2,$3,$4::jsonb,$5::jsonb,'pass',$6,$7,$8)", [inspId, plan.code, OP, JSON.stringify({ colour: "dark brown", smell: "earthy", texture: "crumbly", temperature_ok: true, no_visible_plastic: true }), JSON.stringify(f.gi), "Seeded demo inspection (simulated batch).", gi, iso(tI)]);
      evs.push({ ts: iso(tI), type: "inspection", actor: OP, payload: { inspection_id: inspId, result: "pass", gi } });
      evs.push({ ts: iso(tI + 60_000), type: "stage_changed", actor: OP, payload: { from: "curing", to: "ready", inspection_id: inspId } });
      finalG = Math.round((last.dry_kg + last.water_kg) * 1000 * 0.82);
      harvestedAt = iso(lastTs);
      evs.push({ ts: harvestedAt, type: "harvest", actor: OP, payload: { final_mass_g: finalG, method: "load_cell" } });
      grade = "B";
      const codes = [`${plan.code}-B01`, `${plan.code}-B02`, `${plan.code}-B03`];
      const sizes = [Math.round(finalG * 0.34), Math.round(finalG * 0.33), finalG - Math.round(finalG * 0.34) - Math.round(finalG * 0.33)];
      codes.forEach((c, k) => bagRows.push([c, plan.code, u.society, sizes[k], "stock", iso(lastTs + 2 * 60_000)]));
      evs.push({ ts: iso(lastTs + 120_000), type: "packaged", actor: OP, payload: { bags: codes, sizes_g: sizes } });
      stage = "packaged";
    }

    // ----- chain: sort, number, hash, insert -----
    evs.sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0));
    let prev = GENESIS; const chain: unknown[][] = [];
    for (let k = 0; k < evs.length; k++) {
      const e = evs[k]!; const ev: ChainEvent = { batch: plan.code, seq: k + 1, ts: e.ts, type: e.type, actor: e.actor, payload: e.payload };
      const hash = await hashEvent(prev, ev); chain.push([plan.code, ev.seq, ev.ts, ev.type, ev.actor, ev.payload, prev, hash]); prev = hash;
    }
    // listing + orders need the chain head too: add them after the base chain so their events are part of it
    let head = prev, headSeq = evs.length;
    const extra: Ev[] = [];
    const listRows: unknown[][] = [], orderRows: unknown[][] = [];
    if (plan.finished && bagRows.length) {
      const f = plan.finished, total = bagRows.reduce((a, r) => a + (r[3] as number), 0);
      const listG = (bagRows[0]![3] as number) + (bagRows[1]![3] as number);
      const lid = ulid(lastTs + 3 * 60_000);
      listRows.push([lid, u.society, plan.code, "B", listG, f.sold ? listG - f.sold.g : listG, 9, 14, "open", iso(lastTs + 3 * 60_000)]);
      extra.push({ ts: iso(lastTs + 3 * 60_000), type: "listed", actor: "u-admin", payload: { listing_id: lid, grade: "B", qty_g: listG } });
      if (f.sold) { const oid = ulid(lastTs + 5 * 3600_000); orderRows.push([oid, lid, f.sold.buyer, u.society, plan.code, f.sold.g, "sale", "fulfilled", "u-buyer", iso(lastTs + 5 * 3600_000), iso(lastTs + 24 * H)]); extra.push({ ts: iso(lastTs + 5 * 3600_000), type: "order", actor: "u-buyer", payload: { order_id: oid, qty_g: f.sold.g, kind: "sale", status: "fulfilled" } }); }
      if (f.reuse) { const oid = ulid(lastTs + 6 * 3600_000); const g = bagRows[2]![3] as number; orderRows.push([oid, null, null, u.society, plan.code, g, "internal_reuse", "fulfilled", "u-admin", iso(lastTs + 6 * 3600_000), iso(lastTs + 6 * 3600_000)]); extra.push({ ts: iso(lastTs + 6 * 3600_000), type: "order", actor: "u-admin", payload: { order_id: oid, qty_g: g, kind: "internal_reuse", status: "fulfilled" } }); }
      void total;
    }
    for (const e of extra) { const ev: ChainEvent = { batch: plan.code, seq: ++headSeq, ts: e.ts, type: e.type, actor: e.actor, payload: e.payload }; const hash = await hashEvent(head, ev); chain.push([plan.code, ev.seq, ev.ts, ev.type, ev.actor, ev.payload, head, hash]); head = hash; }

    await insertRows("batch_events", ["batch", "seq", "ts", "type", "actor", "payload", "prev_hash", "hash"], ["text", "int", "timestamptz", "text", "text", "jsonb", "text", "text"], chain);
    await sql.query("update batches set stage=$2, grade=$3, harvested_at=$4, final_mass_g=$5, intake_closed_at=$6, head_seq=$7, head_hash=$8 where code=$1", [plan.code, stage, grade, harvestedAt, finalG, iso(startMs + 10 * H), headSeq, head]);
    if (cmdRows.length) await insertRows("commands", ["id", "unit", "batch", "kind", "params", "status", "requested_by", "created_at", "done_at", "expires_at"], ["text", "text", "text", "text", "jsonb", "text", "text", "timestamptz", "timestamptz", "timestamptz"], cmdRows);
    if (corrRows.length) await insertRows("corrections", ["id", "batch", "kind", "recommendation", "command_id", "before", "after", "outcome", "created_at", "measured_at", "by_user"], ["text", "text", "text", "jsonb", "text", "jsonb", "jsonb", "text", "timestamptz", "timestamptz", "text"], corrRows);
    if (bagRows.length) await insertRows("bags", ["code", "batch", "society", "qty_g", "status", "created_at"], ["text", "text", "text", "int", "text", "timestamptz"], bagRows);
    if (listRows.length) await insertRows("listings", ["id", "society", "batch", "grade", "qty_g", "qty_left_g", "price_low", "price_high", "status", "created_at"], ["text", "text", "text", "text", "int", "int", "int", "int", "text", "timestamptz"], listRows);
    if (orderRows.length) await insertRows("orders", ["id", "listing", "buyer", "society", "batch", "qty_g", "kind", "status", "placed_by", "created_at", "updated_at"], ["text", "text", "text", "text", "text", "int", "text", "text", "text", "timestamptz", "timestamptz"], orderRows);
    if (plan.finished) await sql.query("update bags set status = case when code like '%B03' then 'reused' when code like '%B01' and $2::boolean then 'sold' else 'listed' end where batch = $1", [plan.code, !!plan.finished.sold]);
    lastState = steps[steps.length - 1]!.s; lastParams = p;
    console.log(`${plan.code}: ${rows.length} readings, ${chain.length} events, stage ${stage}`);
  }
  // live simulator continues from the last state of the unit's final batch
  await sql.query("update units set last_seq=$2, last_seen_at=$3, status='online', profile = profile || $4::jsonb where code=$1", [u.code, seq, iso(lastState ? (lastState as { ms: number }).ms : NOW), JSON.stringify({ sim: { auto_operator: u.autoOperator, params: lastParams, state: lastState } })]);
}

await sql.query("alter table batches enable trigger batches_head_forward");
for (const u of UNITS) for (const b of u.batches) if (b.stage === "active" || b.stage === "curing") await recomputeBatch(b.code, NOW);
for (const u of UNITS) await syncAnomalies(u.code, NOW);
const [c] = (await sql.query("select (select count(*) from readings)::int r, (select count(*) from batch_events)::int e, (select count(*) from batches)::int b")) as { r: number; e: number; b: number }[];
console.log(`seeded: ${c!.b} batches, ${c!.r} readings, ${c!.e} chain events`);
