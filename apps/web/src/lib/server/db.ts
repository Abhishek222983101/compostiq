import "server-only";
import { neon, neonConfig, type NeonQueryFunction } from "@neondatabase/serverless";

/** Retry transient network failures (DNS blips, resets) twice with a short backoff. Statements are idempotent or conditional, so a retry is safe. */
neonConfig.fetchFunction = async (input: RequestInfo | URL, init?: RequestInit) => {
  let last: unknown;
  for (let i = 0; i < 3; i++) {
    try { return await fetch(input, init); } catch (e) { last = e; await new Promise((r) => setTimeout(r, 150 * (i + 1))); }
  }
  throw last;
};

let _sql: NeonQueryFunction<false, false> | null = null;
/** Neon HTTP driver: one request per statement, no connection pool to leak. Write interactive logic as single CTE statements. */
export function sql(): NeonQueryFunction<false, false> {
  if (_sql) return _sql;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  _sql = neon(url);
  return _sql;
}
export type Row = Record<string, unknown>;
