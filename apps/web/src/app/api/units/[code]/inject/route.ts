import { after } from "next/server";
import { tickSim } from "@/lib/server/sim";
import { z } from "zod";
import { errorResponse, HttpError } from "@/lib/server/auth";
import { jsonBody, unitFor } from "@/lib/server/guard";
import { sql } from "@/lib/server/db";
import { appendEvent } from "@/lib/server/chain-db";

const Body = z.object({ what: z.enum(["probe_disconnect", "offline", "dry_spell", "weight_glitch", "add_dry"]), kg: z.number().min(0.1).max(1.5).optional() });

/** Simulated units only: lets a judge cause a labelled fault or physical action and watch the system react. Never touches a real unit. */
export const maxDuration = 60;
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    after(() => tickSim().catch((e) => console.error("tick", e)));
    const { code } = await params;
    const { session, unit } = await unitFor(code, "operator", "platform_admin");
    if (unit.kind !== "simulated") throw new HttpError(422, "Only simulated units accept injected faults.");
    const p = Body.safeParse(await jsonBody(req, 500));
    if (!p.success) throw new HttpError(400, "Unknown fault.");
    const db = sql();
    const now = Date.now();
    const [row] = (await db`select profile from units where code = ${unit.code}`) as { profile: { sim: { state: { ms: number; water_kg: number; dry_kg: number; S: number }; faults?: Record<string, number> } } }[];
    const sim = row!.profile.sim; const f = sim.faults ?? {};
    const [b] = (await db`select code from batches where unit = ${unit.code} and stage in ('active','curing','ready') order by opened_at desc limit 1`) as { code: string }[];
    if (p.data.what === "probe_disconnect") f.probe_until = now + 25 * 60_000;
    if (p.data.what === "offline") f.offline_until = now + 20 * 60_000;
    if (p.data.what === "weight_glitch") f.weight_glitch_until = now + 20 * 60_000;
    if (p.data.what === "dry_spell") sim.state.water_kg = Math.max(0.5, sim.state.water_kg - 0.2 * (sim.state.water_kg + sim.state.dry_kg)); // wring out 20 % of the mass as water
    if (p.data.what === "add_dry") { const kg = p.data.kg ?? 1; sim.state.dry_kg += kg * 0.9; sim.state.water_kg += kg * 0.1; if (b) await appendEvent(b.code, { type: "dry_added", actor: `operator:${session.uid}`, payload: { kg } }); }
    sim.faults = f;
    await db`update units set profile = jsonb_set(profile, '{sim}', ${JSON.stringify(sim)}::jsonb), ticked_at = null where code = ${unit.code}`;
    await db`insert into audit_log (actor, action, target, detail) values (${session.uid}, 'inject', ${unit.code}, ${JSON.stringify(p.data)}::jsonb)`;
    return Response.json({ ok: true, label: "Simulated", what: p.data.what });
  } catch (e) { return errorResponse(e); }
}
