import { z } from "zod";
import { errorResponse, HttpError } from "@/lib/server/auth";
import { batchFor, jsonBody } from "@/lib/server/guard";
import { sql } from "@/lib/server/db";
import { appendEvent } from "@/lib/server/chain-db";

const Body = z.object({ to: z.enum(["curing", "ready"]) });
const ORDER = ["active", "curing", "ready", "harvested", "packaged"];

/** Gates: curing needs the phase detector to say cooling or curing; ready needs a PASSED inspection. Harvest has its own route. */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params;
    const { session, batch } = await batchFor(code, "operator", "society_admin", "platform_admin");
    const p = Body.safeParse(await jsonBody(req, 300));
    if (!p.success) throw new HttpError(400, "Stage must be curing or ready.");
    if (ORDER.indexOf(p.data.to) !== ORDER.indexOf(batch.stage) + 1) throw new HttpError(409, `A ${batch.stage} batch can't move to ${p.data.to}. Stages go in order.`);
    const db = sql();
    let inspectionId: string | null = null;
    if (p.data.to === "curing" && !["cooling", "curing"].includes(batch.phase ?? "")) throw new HttpError(409, `Not yet: the batch is still ${batch.phase ?? "mesophilic"}. Curing starts once it has cooled.`);
    if (p.data.to === "ready") {
      const [i] = (await db`select id, result from inspections where batch = ${batch.code} order by created_at desc limit 1`) as { id: string; result: string }[];
      if (!i || i.result !== "pass") throw new HttpError(409, "Ready for harvest needs a passed inspection first. Run the inspection on this batch.");
      inspectionId = i.id;
    }
    const done = await db`update batches set stage = ${p.data.to} where code = ${batch.code} and stage = ${batch.stage} returning code`;
    if (!done.length) throw new HttpError(409, "The batch changed while you were doing that. Reload and try again.");
    await appendEvent(batch.code, { type: "stage_changed", actor: `${session.role}:${session.uid}`, payload: { from: batch.stage, to: p.data.to, ...(inspectionId ? { inspection_id: inspectionId } : {}) } });
    return Response.json({ ok: true, stage: p.data.to });
  } catch (e) { return errorResponse(e); }
}
