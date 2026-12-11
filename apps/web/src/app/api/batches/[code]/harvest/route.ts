import { errorResponse, HttpError } from "@/lib/server/auth";
import { batchFor } from "@/lib/server/guard";
import { sql } from "@/lib/server/db";
import { appendEvent } from "@/lib/server/chain-db";

/** Harvest weighs the compost from the load cell (last reading). Only an operator-approved Ready batch can be harvested. */
export async function POST(_: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params;
    const { session, batch } = await batchFor(code, "operator", "society_admin", "platform_admin");
    if (batch.stage !== "ready") throw new HttpError(409, "Only a batch marked Ready for harvest can be harvested.");
    const db = sql();
    const [w] = (await db`select weight_g, ts from readings where batch = ${batch.code} and weight_g is not null order by ts desc limit 1`) as { weight_g: number; ts: string }[];
    if (!w) throw new HttpError(409, "No weight reading yet. Wait for the load cell.");
    const final = Math.round(w.weight_g * 0.82); // wet mass → finished compost after final drying/screening [ASSUMED factor; replace with the tray's own weight in Q12]
    const done = await db`update batches set stage = 'harvested', harvested_at = now(), final_mass_g = ${final} where code = ${batch.code} and stage = 'ready' returning code`;
    if (!done.length) throw new HttpError(409, "The batch changed while you were doing that.");
    await appendEvent(batch.code, { type: "harvest", actor: `${session.role}:${session.uid}`, payload: { final_mass_g: final, method: "load_cell", reading_ts: new Date(w.ts).toISOString() } });
    return Response.json({ ok: true, final_mass_g: final });
  } catch (e) { return errorResponse(e); }
}
