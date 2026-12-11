import "server-only";
import { sql } from "./db";
import { loadChain } from "./chain-db";
import type { BatchState } from "./state";
import prices from "@/content/data/prices.json";
import factors from "@/content/data/factors.json";
import { co2eAvoided, gradeBatch, matchBuyers, priceBand, type Buyer, type PriceTable } from "@ciq/engine";
import type { FleetData, UnitRow } from "@/lib/ui/live";

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export const PRICE_TABLE = prices as PriceTable;
export const FACTORS = factors as Parameters<typeof co2eAvoided>[1];

export async function getFleet(society?: string | null): Promise<FleetData> {
  const db = sql();
  const [units, anomalies, today] = await Promise.all([
    db`select u.code, u.kind, u.society, u.status, u.last_seen_at, u.interval_s,
         b.code as batch, b.phase, b.state,
         (select t_core from readings r where r.unit = u.code and t_core is not null order by ts desc limit 1) as t_core,
         (select t_amb from readings r where r.unit = u.code and t_amb is not null order by ts desc limit 1) as t_amb,
         (select moist_pct from readings r where r.unit = u.code and moist_pct is not null order by ts desc limit 1) as moisture,
         (select weight_g from readings r where r.unit = u.code and weight_g is not null order by ts desc limit 1) as weight_g
       from units u left join lateral (select * from batches where unit = u.code and stage in ('active','curing','ready') order by opened_at desc limit 1) b on true
       where u.code not like 'DRL-%' and (${society ?? null}::text is null or u.society = ${society ?? null}) order by u.code`,
    db`select unit, code, severity from anomalies where closed_at is null`,
    db`select
         (select coalesce(sum(greatest(0, (payload->>'weight_g')::float8)), 0) / 1000 from batch_events where type = 'intake' and ts > now() - interval '30 days') as wet_in,
         (select count(*)::int from batches where stage in ('active','curing','ready')) as active,
         (select count(*)::int from corrections where created_at > now() - interval '7 days') as corr,
         (select count(*)::int from corrections where created_at > now() - interval '7 days' and outcome = 'improved') as improved,
         (select count(*)::int from anomalies where closed_at is null and severity <> 'info') as alerts`,
  ]);
  const byUnit = new Map<string, Row[]>();
  for (const a of anomalies as Row[]) (byUnit.get(a.unit) ?? byUnit.set(a.unit, []).get(a.unit)!).push(a);
  const now = Date.now();
  const rows: UnitRow[] = (units as Row[]).map((u) => {
    const seen = u.last_seen_at ? new Date(u.last_seen_at).getTime() : null;
    const faults = (byUnit.get(u.code) ?? []).filter((a) => a.severity !== "info").map((a) => a.code as string);
    const silent = seen === null || now - seen > Math.max(900, 6 * u.interval_s) * 1000;
    return { code: u.code, kind: u.kind, society: u.society, status: silent ? "offline" : faults.length ? "fault" : "online", batch: u.batch, phase: u.phase, t_core: u.t_core === null ? null : Number(u.t_core), t_amb: u.t_amb === null ? null : Number(u.t_amb), moisture: u.moisture === null ? null : Number(u.moisture), weight_kg: u.weight_g === null ? null : Number(u.weight_g) / 1000, last_seen: u.last_seen_at ? new Date(u.last_seen_at).toISOString() : null, faults };
  });
  const t = (today as Row[])[0]!;
  return { units: rows, totals: { wet_in_today_kg: Math.round(Number(t.wet_in) * 10) / 10, active_batches: t.active, corrections_today: t.corr, improved_today: t.improved, open_alerts: t.alerts }, as_of: new Date().toISOString() };
}

export async function getUnit(code: string) {
  const db = sql();
  const [[u], series, anomalies, cmds, [batch]] = await Promise.all([
    db`select code, society, kind, label, fw_version, last_seq, last_seen_at, interval_s, status from units where code = ${code}` as Promise<Row[]>,
    db`select (extract(epoch from ts) * 1000)::float8 as ts, t_core, t_amb, moist_pct, weight_g, lid from readings where unit = ${code} and ts > now() - interval '24 hours' order by ts asc` as Promise<Row[]>,
    db`select id, code, severity, detail, suggested, opened_at, closed_at from anomalies where unit = ${code} order by opened_at desc limit 12` as Promise<Row[]>,
    db`select id, kind, params, status, refused_reason, requested_by, created_at, done_at from commands where unit = ${code} order by created_at desc limit 12` as Promise<Row[]>,
    db`select code, stage, phase, state, opened_at from batches where unit = ${code} and stage in ('active','curing','ready') order by opened_at desc limit 1` as Promise<Row[]>,
  ]);
  return u ? { unit: u, series, anomalies, commands: cmds, batch: batch ?? null } : null;
}

export async function listBatches(society?: string | null) {
  const rows = (await sql()`select b.code, b.society, b.unit, b.stage, b.phase, b.grade, b.source, b.opened_at, b.harvested_at, b.final_mass_g, b.start_mass_g, b.head_seq, b.sim, b.state, u.kind as unit_kind
    from batches b join units u on u.code = b.unit where (${society ?? null}::text is null or b.society = ${society ?? null}) order by b.opened_at desc`) as Row[];
  return rows;
}

export async function getBatch(code: string) {
  const db = sql();
  const [[b], hourly, recent, events, corrections, inspections, bags, listing, ests] = await Promise.all([
    db`select b.*, u.kind as unit_kind, u.last_seen_at from batches b join units u on u.code = b.unit where b.code = ${code}` as Promise<Row[]>,
    db`select (extract(epoch from date_trunc('hour', ts)) * 1000)::float8 as ts, percentile_cont(0.5) within group (order by t_core) as core, percentile_cont(0.5) within group (order by t_amb) as amb, percentile_cont(0.5) within group (order by moist_pct) as moist, percentile_cont(0.5) within group (order by weight_g) as weight from readings where batch = ${code} group by 1 order by 1` as Promise<Row[]>,
    db`select (extract(epoch from ts) * 1000)::float8 as ts, t_core, t_amb, moist_pct, weight_g from readings where batch = ${code} and ts > now() - interval '6 hours' order by ts asc` as Promise<Row[]>,
    db`select seq, to_char(ts at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as ts, type, actor, payload, hash from batch_events where batch = ${code} and type <> 'readings_hour' order by seq desc limit 120` as Promise<Row[]>,
    db`select id, kind, recommendation, before, after, outcome, created_at, measured_at, by_user from corrections where batch = ${code} order by created_at desc limit 20` as Promise<Row[]>,
    db`select id, by_user, checklist, germination, lab, result, notes, gi, created_at, (select count(*)::int from inspection_photos p where p.inspection = inspections.id) as photos from inspections where batch = ${code} order by created_at desc` as Promise<Row[]>,
    db`select code, qty_g, status from bags where batch = ${code} order by code` as Promise<Row[]>,
    db`select id, grade, qty_g, qty_left_g, price_low, price_high, status from listings where batch = ${code} order by created_at desc limit 1` as Promise<Row[]>,
    db`select payload, created_at from estimates where batch = ${code} order by created_at desc limit 1` as Promise<Row[]>,
  ]);
  if (!b) return null;
  return { batch: b, state: (b.state ?? {}) as Partial<BatchState>, hourly, recent, events, corrections, inspections, bags, listing: listing?.[0] ?? null, estimate: ests?.[0]?.payload ?? null };
}

/** Public passport: the whole chain plus the human-readable story. Contains no secrets and no personal data. */
export async function getPassport(code: string) {
  const db = sql();
  const [[b], chain, hourly, corrections, inspections, bags] = await Promise.all([
    db`select code, society, unit, stage, grade, source, start_mass_g, final_mass_g, opened_at, harvested_at, head_seq, head_hash, sim from batches where code = ${code}` as Promise<Row[]>,
    loadChain(code),
    db`select (extract(epoch from date_trunc('hour', ts)) * 1000)::float8 as ts, percentile_cont(0.5) within group (order by t_core) as core, percentile_cont(0.5) within group (order by t_amb) as amb from readings where batch = ${code} group by 1 order by 1` as Promise<Row[]>,
    db`select kind, before, after, outcome, created_at from corrections where batch = ${code} order by created_at` as Promise<Row[]>,
    db`select result, gi, checklist, germination, lab, created_at from inspections where batch = ${code} order by created_at desc limit 1` as Promise<Row[]>,
    db`select code, qty_g, status from bags where batch = ${code} order by code` as Promise<Row[]>,
  ]);
  if (!b) return null;
  const insp = inspections?.[0] ?? null;
  const grade = insp ? gradeBatch({ inspection_passed: insp.result === "pass", gi: insp.gi === null ? null : Number(insp.gi), lab: insp.lab ?? null }) : null;
  return { batch: b, chain, fingerprint: hourly.map((h) => [Number(h.ts), h.core === null ? null : Math.round(Number(h.core) * 10) / 10, h.amb === null ? null : Math.round(Number(h.amb) * 10) / 10]), corrections, inspection: insp, grade, bags };
}

export async function getMarket() {
  const db = sql();
  const [listings, buyers, socs] = await Promise.all([
    db`select l.id, l.society, l.batch, l.grade, l.qty_g, l.qty_left_g, l.price_low, l.price_high, l.status, l.created_at, b.harvested_at, b.sim, s.name as society_name, s.lat, s.lng,
         (select gi from inspections i where i.batch = l.batch order by created_at desc limit 1) as gi
       from listings l join batches b on b.code = l.batch join societies s on s.code = l.society order by l.created_at desc` as Promise<Row[]>,
    db`select id, name, kind, lat, lng, min_kg, max_kg, grades, reliability, demo from buyers` as Promise<Row[]>,
    db`select code, lat, lng from societies` as Promise<Row[]>,
  ]);
  const soc = new Map(socs.map((s) => [s.code as string, s]));
  const bys: Buyer[] = buyers.map((b) => ({ id: b.id, name: b.name, kind: b.kind, lat: b.lat, lng: b.lng, min_kg: b.min_kg, max_kg: b.max_kg, grades: b.grades, reliability: b.reliability, demo: b.demo }));
  const out = listings.map((l) => {
    const s = soc.get(l.society)!;
    const band = priceBand(l.grade, PRICE_TABLE);
    const suggestions = l.qty_left_g > 0 ? matchBuyers({ grade: l.grade, qty_kg: l.qty_left_g / 1000, society: { lat: s.lat, lng: s.lng } }, bys).slice(0, 3) : [];
    return { ...l, band, suggestions };
  });
  return { listings: out, buyers: bys };
}

export async function getSociety(code: string) {
  const db = sql();
  const [[soc], units, batches, bags, orders, wet, harvested, anomalies] = await Promise.all([
    db`select code, name, ward, city, bwg_status, demo from societies where code = ${code}` as Promise<Row[]>,
    db`select code, kind, label, status, last_seen_at from units where society = ${code} order by code` as Promise<Row[]>,
    db`select code, stage, phase, grade, opened_at, harvested_at, final_mass_g, start_mass_g from batches where society = ${code} order by opened_at desc` as Promise<Row[]>,
    db`select status, count(*)::int n, coalesce(sum(qty_g), 0)::int g from bags where society = ${code} group by status` as Promise<Row[]>,
    db`select id, batch, qty_g, kind, status, created_at from orders where society = ${code} order by created_at desc limit 20` as Promise<Row[]>,
    db`select coalesce(sum((payload->>'weight_g')::float8), 0)::float8 / 1000 as kg from batch_events e join batches b on b.code = e.batch where b.society = ${code} and e.type = 'intake'` as Promise<Row[]>,
    db`select coalesce(sum(final_mass_g), 0)::float8 / 1000 as kg from batches where society = ${code} and final_mass_g is not null` as Promise<Row[]>,
    db`select a.unit, a.code, a.severity, a.suggested, a.opened_at from anomalies a join units u on u.code = a.unit where u.society = ${code} and a.closed_at is null and a.severity <> 'info'` as Promise<Row[]>,
  ]);
  if (!soc) return null;
  const processed = Number((wet as Row[])[0]!.kg);
  return { society: soc, units, batches, bags, orders, anomalies, processed_kg: Math.round(processed * 10) / 10, produced_kg: Math.round(Number((harvested as Row[])[0]!.kg) * 10) / 10, co2e: co2eAvoided(processed, FACTORS) };
}

export async function getImpact() {
  const db = sql();
  const [socs, months] = await Promise.all([
    db`select s.code, s.name,
         coalesce((select sum((payload->>'weight_g')::float8) from batch_events e join batches b on b.code = e.batch where b.society = s.code and e.type = 'intake'), 0)::float8 / 1000 as processed_kg,
         coalesce((select sum(final_mass_g) from batches b where b.society = s.code and final_mass_g is not null), 0)::float8 / 1000 as produced_kg,
         coalesce((select sum(qty_g) from orders o where o.society = s.code and o.kind = 'sale' and o.status = 'fulfilled'), 0)::float8 / 1000 as sold_kg,
         coalesce((select sum(qty_g) from orders o where o.society = s.code and o.kind = 'internal_reuse'), 0)::float8 / 1000 as reused_kg
       from societies s order by s.code` as Promise<Row[]>,
    db`select to_char(date_trunc('month', e.ts), 'YYYY-MM') as month, sum((payload->>'weight_g')::float8)::float8 / 1000 as processed from batch_events e where type = 'intake' group by 1 order by 1` as Promise<Row[]>,
  ]);
  const totalProcessed = socs.reduce((a, s) => a + Number(s.processed_kg), 0);
  const batchesWithPassport = (await sql()`select count(*)::int n from batches where head_seq > 0`)[0] as { n: number };
  return { societies: socs.map((s) => ({ code: s.code as string, name: s.name as string, processed_kg: Number(s.processed_kg), produced_kg: Number(s.produced_kg), sold_kg: Number(s.sold_kg), reused_kg: Number(s.reused_kg) })), months: months.map((m) => ({ month: m.month, processed: Number(m.processed) })), co2e: co2eAvoided(totalProcessed, FACTORS), passports: batchesWithPassport.n };
}
