import { errorResponse, HttpError, requireRole, canSeeSociety } from "@/lib/server/auth";
import { sql } from "@/lib/server/db";
import { finalizeCorrections } from "@/lib/server/corrections";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireRole("operator", "society_admin", "platform_admin");
    const { id } = await params;
    if (!/^[0-9A-Z]{26}$/.test(id)) throw new HttpError(400, "Bad correction id.");
    const [c] = (await sql()`select c.batch, c.outcome, b.society from corrections c join batches b on b.code = c.batch where c.id = ${id}`) as { batch: string; outcome: string; society: string }[];
    if (!c) throw new HttpError(404, "No such correction.");
    if (!canSeeSociety(s, c.society)) throw new HttpError(403, "That correction belongs to another society.");
    const done = await finalizeCorrections(c.batch);
    const [now] = (await sql()`select outcome, before, after, created_at from corrections where id = ${id}`) as { outcome: string; before: unknown; after: unknown; created_at: string }[];
    if (now!.outcome === "pending") return Response.json({ ok: true, outcome: "pending", message: "Still settling. The re-check runs ten minutes after the water went in.", created_at: now!.created_at }, { status: 202 });
    return Response.json({ ok: true, finalized: done, ...now });
  } catch (e) { return errorResponse(e); }
}
