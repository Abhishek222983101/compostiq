import { z } from "zod";
import { errorResponse, HttpError } from "@/lib/server/auth";
import { batchFor, jsonBody } from "@/lib/server/guard";
import { sql } from "@/lib/server/db";
import { appendEvent } from "@/lib/server/chain-db";

const Body = z.object({ bags: z.number().int().min(1).max(8) });
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params;
    const { session, batch } = await batchFor(code, "society_admin", "operator", "platform_admin");
    if (batch.stage !== "harvested") throw new HttpError(409, "Package a batch after it has been harvested.");
    const p = Body.safeParse(await jsonBody(req, 200));
    if (!p.success) throw new HttpError(400, "Choose 1 to 8 bags.");
    const db = sql();
    const [b] = (await db`select final_mass_g from batches where code = ${batch.code}`) as { final_mass_g: number }[];
    const n = p.data.bags, each = Math.floor(b!.final_mass_g / n), codes = Array.from({ length: n }, (_, i) => `${batch.code}-B${String(i + 1).padStart(2, "0")}`);
    const sizes = codes.map((_, i) => (i === n - 1 ? b!.final_mass_g - each * (n - 1) : each));
    const done = await db`update batches set stage = 'packaged' where code = ${batch.code} and stage = 'harvested' returning code`;
    if (!done.length) throw new HttpError(409, "The batch changed while you were doing that.");
    await db`insert into bags (code, batch, society, qty_g, status) select x.code, ${batch.code}, ${batch.society}, x.qty, 'stock' from jsonb_to_recordset(${JSON.stringify(codes.map((c, i) => ({ code: c, qty: sizes[i] })))}::jsonb) as x(code text, qty int)`;
    await appendEvent(batch.code, { type: "packaged", actor: `${session.role}:${session.uid}`, payload: { bags: codes, sizes_g: sizes } });
    return Response.json({ ok: true, bags: codes });
  } catch (e) { return errorResponse(e); }
}
