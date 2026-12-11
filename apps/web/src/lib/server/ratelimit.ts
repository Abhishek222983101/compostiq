import "server-only";
/** Best-effort token bucket per key (per serverless instance). Real deployments put this in the edge or Redis; documented in roadmap. */
const buckets = new Map<string, { t: number; n: number }>();
export function allow(key: string, perMinute: number, now = Date.now()): boolean {
  const b = buckets.get(key);
  if (!b || now - b.t > 60_000) { buckets.set(key, { t: now, n: 1 }); if (buckets.size > 5000) buckets.clear(); return true; }
  b.n++;
  return b.n <= perMinute;
}
