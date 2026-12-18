import { z } from "zod";
import { ulid } from "ulid";
import { recommend } from "@ciq/engine";
import { errorResponse, HttpError } from "@/lib/server/auth";
import { batchFor, jsonBody } from "@/lib/server/guard";
import { sql } from "@/lib/server/db";
import { appendEvent } from "@/lib/server/chain-db";
import { recomputeBatch } from "@/lib/server/state";

const Body = z.object({ batch: z.string().max(20) });

/** Approve the CURRENT recommendation. The amount is recomputed here from live data; the client never supplies it. */
export async function POST(req: Request) {
  try {
    const body = Body.safeParse(await jsonBody(req, 300));
    if (!body.success) throw new HttpError(400, "Say which batch.");
    const { session, batch } = await batchFor(body.data.batch, "operator", "society_admin", "platform_admin");
    if (!["active", "curing"].includes(batch.stage)) throw new HttpError(409, "Only an open batch can be corrected.");
    const db = sql();
    const [pending] = (await db`select id from corrections where batch = ${batch.code} and outcome = 'pending'`) as { id: string }[];
    if (pending) throw new HttpError(409, "A correction is already waiting for its re-check.");
    const st = await recomputeBatch(batch.code);
    if (!st?.recommendation || st.recommendation.kind === "none" || st.recommendation.amount <= 0) throw new HttpError(409, st?.recommendation?.reason ?? "No correction needed right now.");
    const rec = recommend({ wet_mass_kg: st.mass_kg!, moisture_pct: st.moisture_pct!, water_used_today_l: 0, core_c: st.core_c });
    void rec;
    const r = st.recommendation;
    const id = ulid();
    let commandId: string | null = null;
    if (r.kind === "water") {
      commandId = ulid();
      await db`insert into commands (id, unit, batch, kind, params, requested_by, expires_at) values (${commandId}, ${batch.unit}, ${batch.code}, 'spray', ${JSON.stringify({ ml: Math.round(r.amount * 1000) })}::jsonb, ${session.uid}, now() + (select make_interval(secs => greatest(600, 2 * interval_s + 120)) from units where code = ${batch.unit}))`;
    }
    await db`insert into corrections (id, batch, kind, recommendation, command_id, before, by_user) values (${id}, ${batch.code}, ${r.kind}, ${JSON.stringify(r)}::jsonb, ${commandId}, ${JSON.stringify({ moisture_pct: st.moisture_pct })}::jsonb, ${session.uid})`;
    await appendEvent(batch.code, { type: "correction_approved", actor: `${session.role}:${session.uid}`, payload: { correction_id: id, kind: r.kind, amount: r.amount, unit: r.unit, formula: r.formula.text, before_moisture_pct: st.moisture_pct } });
    return Response.json({ ok: true, id, kind: r.kind, amount: r.amount, unit: r.unit, command_id: commandId, recheck_after_min: r.wait_minutes }, { status: 201 });
  } catch (e) { return errorResponse(e); }
}
