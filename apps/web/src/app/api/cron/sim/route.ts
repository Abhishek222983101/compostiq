import { tickSim } from "@/lib/server/sim";
export const maxDuration = 60;
export const runtime = "nodejs";
/** Keeps simulated units alive. Vercel Cron sends `Authorization: Bearer $CRON_SECRET`; so can a GitHub Action or curl. */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) return Response.json({ error: "Unauthorised." }, { status: 401 });
  return Response.json({ ok: true, ticked: await tickSim() });
}
