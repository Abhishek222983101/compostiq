import { after } from "next/server";
import { tickSim } from "@/lib/server/sim";
import { sql } from "@/lib/server/db";
import { errorResponse } from "@/lib/server/auth";
export const maxDuration = 60;
export async function GET() {
  try {
    after(() => tickSim().catch((e) => console.error("tick", e)));
    const t0 = Date.now();
    const [[db], units, q, ing] = await Promise.all([
      sql()`select now() as now, (select count(*)::int from batch_events) as events, (select count(*)::int from readings) as readings`,
      sql()`select code, kind, status, last_seen_at, interval_s from units where code not like 'DRL-%' order by code`,
      sql()`select count(*)::int n from quarantine where received_at > now() - interval '24 hours'`,
      sql()`select max(last_seen_at) as last from units where code not like 'DRL-%'`,
    ]);
    return Response.json({ db_ms: Date.now() - t0, events: (db as { events: number }).events, readings: (db as { readings: number }).readings, units, quarantined_24h: (q[0] as { n: number }).n, last_ingest: (ing[0] as { last: string }).last, as_of: new Date().toISOString() });
  } catch (e) { return errorResponse(e); }
}
