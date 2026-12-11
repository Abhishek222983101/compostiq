/* Keep-alive runner for the simulated units. The simulator itself runs inside the app (apps/web/src/lib/server/sim.ts) so that every
   reading goes through the same signed ingest a real unit uses. This script only pokes the cron endpoint on a timer.
   Usage: APP_URL=https://compostiq.vercel.app CRON_SECRET=... pnpm sim */
const app = process.env.APP_URL ?? "http://localhost:3000";
const secret = process.env.CRON_SECRET;
if (!secret) { console.error("set CRON_SECRET"); process.exit(2); }
const every = Number(process.env.EVERY_S ?? 30) * 1000;
async function tick() {
  try {
    const r = await fetch(`${app}/api/cron/sim`, { headers: { authorization: `Bearer ${secret}` } });
    const j = (await r.json()) as { ticked?: { unit: string; readings: number }[]; error?: string };
    console.log(new Date().toISOString(), r.status, j.ticked?.map((t) => `${t.unit}:${t.readings}`).join(" ") ?? j.error);
  } catch (e) { console.error("tick failed", e instanceof Error ? e.message : e); }
}
await tick();
setInterval(tick, every);
export {};
