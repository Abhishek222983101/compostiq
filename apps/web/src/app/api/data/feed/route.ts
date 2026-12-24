import { after } from "next/server";
import { tickSim } from "@/lib/server/sim";
import { sql } from "@/lib/server/db";
import { errorResponse } from "@/lib/server/auth";

/** One mixed, newest-first feed for the live page: readings, commands, corrections, anomalies and passport events. */
export const maxDuration = 60;
export async function GET() {
  try {
    after(() => tickSim().catch((e) => console.error("tick", e)));
    const db = sql();
    const [cmds, corr, anom, evs, rd] = await Promise.all([
      db`select c.id, c.unit, c.kind, c.params, c.status, c.refused_reason, c.created_at as at from commands c order by c.created_at desc limit 12`,
      db`select c.id, c.batch, c.kind, c.before, c.after, c.outcome, coalesce(c.measured_at, c.created_at) as at from corrections c order by coalesce(c.measured_at, c.created_at) desc limit 8`,
      db`select a.id, a.unit, a.code, a.severity, a.opened_at as at, a.closed_at from anomalies a where a.unit not like 'DRL-%' order by a.opened_at desc limit 8`,
      db`select e.batch, e.seq, e.type, e.actor, to_char(e.ts at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as at from batch_events e where e.type not in ('readings_hour','estimate') order by e.ts desc limit 14`,
      db`select unit, seq, ts as at, t_core, moist_pct, weight_g from (select distinct on (unit) unit, seq, ts, t_core, moist_pct, weight_g from readings where unit not like 'DRL-%' order by unit, ts desc) x order by ts desc`,
    ]);
    type R = Record<string, unknown>;
    const items = [
      ...(cmds as R[]).map((c) => ({ at: c.at, kind: "command", unit: c.unit, text: `${c.kind === "spray" ? `spray ${(c.params as { ml: number }).ml} ml` : `stir ${(c.params as { secs: number }).secs} s`} · ${c.status}${c.refused_reason ? ` (${c.refused_reason})` : ""}` })),
      ...(corr as R[]).map((c) => ({ at: c.at, kind: "correction", unit: String(c.batch), text: `${c.kind} correction ${(c.before as { moisture_pct: number }).moisture_pct}% → ${(c.after as { moisture_pct?: number } | null)?.moisture_pct ?? "…"}% · ${c.outcome}` })),
      ...(anom as R[]).map((a) => ({ at: a.at, kind: "anomaly", unit: a.unit, text: `${a.code} · ${a.severity}${a.closed_at ? " · cleared" : ""}` })),
      ...(evs as R[]).map((e) => ({ at: e.at, kind: "passport", unit: String(e.batch), text: `#${e.seq} ${e.type}` })),
    ].sort((a, b) => new Date(String(b.at)).getTime() - new Date(String(a.at)).getTime()).slice(0, 30);
    return Response.json({ items, latest: rd, as_of: new Date().toISOString() });
  } catch (e) { return errorResponse(e); }
}
