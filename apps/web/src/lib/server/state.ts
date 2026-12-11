import "server-only";
import { detectPhase, estimateMaturity, recommend, stirDue, detectAnomalies, BAND, type Anomaly, type PhaseKey, type R, type Sample } from "@ciq/engine";
import { sql } from "./db";

type Hourly = { ts: number; core: number | null; amb: number | null; moist: number | null };
export type BatchState = {
  phase: PhaseKey; since: string | null; peak_core: number | null; dt_now: number | null; trend: string | null; longest_ge55_h: number;
  age_h: number; estimate: ReturnType<typeof estimateMaturity>; recommendation: ReturnType<typeof recommend> | null;
  stir: ReturnType<typeof stirDue>; mass_kg: number | null; moisture_pct: number | null; core_c: number | null; amb_c: number | null; computed_at: string;
};

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

/** Recompute everything the engine knows about a batch and cache it on the batch row. Called after ingest and before reads that need fresh numbers. */
export async function recomputeBatch(code: string, now = Date.now()): Promise<BatchState | null> {
  const db = sql();
  const [b] = (await db`select code, unit, stage, opened_at, start_mass_g from batches where code = ${code}`) as { code: string; unit: string; stage: string; opened_at: string; start_mass_g: number | null }[];
  if (!b) return null;
  const hrs = (await db`
    select (extract(epoch from date_trunc('hour', ts)) * 1000)::float8 as ts,
           percentile_cont(0.5) within group (order by t_core) as core, percentile_cont(0.5) within group (order by t_amb) as amb,
           percentile_cont(0.5) within group (order by moist_pct) as moist
    from readings where batch = ${code} group by 1 order by 1`) as Hourly[];
  const samples: Sample[] = hrs.map((h) => ({ ts: Number(h.ts) + 1800_000, core: num(h.core), amb: num(h.amb), moist: num(h.moist) }));
  const phase = detectPhase(samples);
  const [agg] = (await db`
    select avg((moist_pct between ${BAND.low} and ${BAND.high})::int)::float8 * 100 as in_band,
           (select weight_g from readings where batch = ${code} and weight_g is not null order by ts desc limit 1) as mass_now,
           (select moist_pct from readings where batch = ${code} and moist_pct is not null order by ts desc limit 1) as moist_now,
           (select t_core from readings where batch = ${code} and t_core is not null order by ts desc limit 1) as core_now,
           (select t_amb from readings where batch = ${code} and t_amb is not null order by ts desc limit 1) as amb_now
    from readings where batch = ${code} and moist_pct is not null`) as { in_band: number | null; mass_now: number | null; moist_now: number | null; core_now: number | null; amb_now: number | null }[];
  const estimate = estimateMaturity({ samples, phase, now_ms: now, start_mass_g: b.start_mass_g, mass_now_g: agg?.mass_now ?? null, moisture_in_band_pct: agg?.in_band ?? null });
  const [lastStir] = (await db`select (extract(epoch from max(ts)) * 1000)::float8 as ms from batch_events where batch = ${code} and type in ('stir_done','stir_manual')`) as { ms: number | null }[];
  const [water] = (await db`select coalesce(sum((payload->>'ml')::float8), 0) / 1000 as l from batch_events where batch = ${code} and type = 'spray_done' and ts > now() - interval '24 hours'`) as { l: number }[];
  const mass = agg?.mass_now != null ? agg.mass_now / 1000 : null;
  const moist = agg?.moist_now ?? null;
  const rec = mass && moist != null ? recommend({ wet_mass_kg: mass, moisture_pct: moist, water_used_today_l: Number(water?.l ?? 0), core_c: agg?.core_now ?? null }) : null;
  const stir = stirDue({ phase: phase.phase, last_stir_ms: lastStir?.ms ? Number(lastStir.ms) : null, now_ms: now, core_c: agg?.core_now ?? null, opened_ms: new Date(b.opened_at).getTime() });
  const state: BatchState = {
    phase: phase.phase, since: phase.since_ms ? new Date(phase.since_ms).toISOString() : null, peak_core: phase.peak_core, dt_now: phase.dt_now, trend: phase.trend, longest_ge55_h: phase.longest_ge55_h,
    age_h: phase.age_h, estimate, recommendation: rec, stir, mass_kg: mass, moisture_pct: moist, core_c: agg?.core_now ?? null, amb_c: agg?.amb_now ?? null, computed_at: new Date(now).toISOString(),
  };
  await db`update batches set phase = ${state.phase}, phase_since = ${state.since}::timestamptz, state = ${JSON.stringify(state)}::jsonb, state_at = now() where code = ${code}`;
  return state;
}

/** Re-evaluate anomaly rules for a unit and sync the anomalies table: open new ones, close those that cleared. */
export async function syncAnomalies(unit: string, now = Date.now()): Promise<Anomaly[]> {
  const db = sql();
  const [u] = (await db`select code, kind, interval_s, last_seen_at from units where code = ${unit}`) as { code: string; kind: "real" | "simulated" | "replay"; interval_s: number; last_seen_at: string | null }[];
  if (!u) return [];
  const [b] = (await db`select code, phase, opened_at from batches where unit = ${unit} and stage in ('active','curing','ready') order by opened_at desc limit 1`) as { code: string; phase: PhaseKey | null; opened_at: string }[];
  const rows = (await db`select (extract(epoch from ts) * 1000)::float8 as ts, t_core, t_amb, moist_pct, weight_g, flags, lid from readings where unit = ${unit} and ts > now() - interval '48 hours' order by ts asc`) as Record<string, unknown>[];
  const recent: R[] = rows.map((r) => ({ ts: Number(r.ts), core: num(r.t_core), amb: num(r.t_amb), moist: num(r.moist_pct), weight_g: num(r.weight_g), flags: r.flags as string[], lid: r.lid as string }));
  const [intake] = (await db`select count(*)::int as n from batch_events where batch = ${b?.code ?? ""} and type = 'intake' and ts > now() - interval '10 minutes'`) as { n: number }[];
  const found = detectAnomalies({ now_ms: now, kind: u.kind, interval_s: u.interval_s, last_seen_ms: u.last_seen_at ? new Date(u.last_seen_at).getTime() : null, recent, phase: b?.phase ?? "mesophilic", age_h: b ? (now - new Date(b.opened_at).getTime()) / 3600_000 : 0, intake_recent: (intake?.n ?? 0) > 0, moisture_band: BAND });
  const open = (await db`select id, code from anomalies where unit = ${unit} and closed_at is null`) as { id: number; code: string }[];
  const have = new Set<string>(open.map((o) => o.code));
  for (const a of found) if (!have.has(a.code)) await db`insert into anomalies (unit, batch, code, severity, detail, suggested) values (${unit}, ${b?.code ?? null}, ${a.code}, ${a.severity}, ${JSON.stringify(a.detail)}::jsonb, ${a.suggested})`;
  const now_codes = new Set<string>(found.map((a) => a.code));
  for (const o of open) if (!now_codes.has(o.code) && o.code !== "INGEST_REJECTED" && o.code !== "SEQ_GAP") await db`update anomalies set closed_at = now() where id = ${o.id}`;
  await db`update anomalies set closed_at = now() where unit = ${unit} and code in ('INGEST_REJECTED','SEQ_GAP') and closed_at is null and opened_at < now() - interval '30 minutes'`;
  return found;
}
