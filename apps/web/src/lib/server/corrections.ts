import "server-only";
import { BAND } from "@ciq/engine";
import { sql } from "./db";
import { appendEvent } from "./chain-db";

export const SETTLE_MIN = 10;

/** Re-measure moisture for corrections whose settle time has passed, record before/after/outcome in the passport. Idempotent. */
export async function finalizeCorrections(batch: string, force = false) {
  const db = sql();
  const pend = (await db`select c.id, c.kind, c.before, c.recommendation, c.created_at, c.command_id, (select status from commands k where k.id = c.command_id) as cmd_status
    from corrections c where c.batch = ${batch} and c.outcome = 'pending' order by c.created_at`) as { id: string; kind: string; before: { moisture_pct: number }; recommendation: Record<string, any>; created_at: string; command_id: string | null; cmd_status: string | null }[]; // eslint-disable-line @typescript-eslint/no-explicit-any
  const out: { id: string; outcome: string; after: number | null }[] = [];
  for (const c of pend) {
    const age = (Date.now() - new Date(c.created_at).getTime()) / 60_000;
    if (c.cmd_status === "refused" || c.cmd_status === "expired") { await db`update corrections set outcome = 'no_change', after = ${JSON.stringify({ note: `command ${c.cmd_status}` })}::jsonb, measured_at = now() where id = ${c.id} and outcome = 'pending'`; out.push({ id: c.id, outcome: "no_change", after: null }); continue; }
    if (!force && (age < SETTLE_MIN || (c.kind === "water" && c.cmd_status !== "done"))) continue;
    const [m] = (await db`select percentile_cont(0.5) within group (order by moist_pct) as v from (select moist_pct from readings where batch = ${batch} and moist_pct is not null and ts > ${c.created_at}::timestamptz + interval '5 minutes' order by ts desc limit 3) x`) as { v: number | null }[];
    let after = m?.v ?? null;
    if (after === null) { const [l] = (await db`select moist_pct from readings where batch = ${batch} and moist_pct is not null order by ts desc limit 1`) as { moist_pct: number }[]; after = l?.moist_pct ?? null; }
    if (after === null) continue;
    const before = Number(c.before.moisture_pct), a = Math.round(Number(after) * 10) / 10;
    const target = BAND.target;
    const gain = Math.abs(before - target) - Math.abs(a - target);
    const outcome = gain >= 2 ? "improved" : gain > -0.5 ? "no_change" : "worse";
    const done = await db`update corrections set after = ${JSON.stringify({ moisture_pct: a })}::jsonb, outcome = ${outcome}, measured_at = now() where id = ${c.id} and outcome = 'pending' returning id`;
    if (!done.length) continue;
    await appendEvent(batch, { type: "correction", actor: "engine", payload: { kind: c.kind, before: { moisture_pct: before }, action: c.kind === "water" ? { ml: Math.round(Number(c.recommendation.amount) * 1000) } : { kg: Number(c.recommendation.amount) }, after: { moisture_pct: a }, outcome } });
    out.push({ id: c.id, outcome, after: a });
    const last2 = (await db`select outcome from corrections where batch = ${batch} and outcome <> 'pending' order by created_at desc limit 2`) as { outcome: string }[];
    if (last2.length === 2 && last2.every((x) => x.outcome !== "improved")) {
      const [u] = (await db`select unit from batches where code = ${batch}`) as { unit: string }[];
      const open = await db`select 1 from anomalies where unit = ${u!.unit} and code = 'CORRECTION_FAILED' and closed_at is null`;
      if (!open.length) await db`insert into anomalies (unit, batch, code, severity, detail, suggested) values (${u!.unit}, ${batch}, 'CORRECTION_FAILED', 'warn', '{}'::jsonb, 'Two corrections in a row did not bring moisture back. Inspect the batch in person: look for dry pockets, a stuck moisture sensor or a leak.')`;
    }
  }
  return out;
}
