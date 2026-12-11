import { errorResponse, HttpError, requireRole, canSeeSociety } from "@/lib/server/auth";
import { sql } from "@/lib/server/db";
import { appendEvent } from "@/lib/server/chain-db";
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireRole("society_admin", "platform_admin");
    const { id } = await params;
    if (!/^[0-9A-Z]{26}$/.test(id)) throw new HttpError(400, "Bad order id.");
    const [o] = (await sql()`select id, society, batch, qty_g, status from orders where id = ${id}`) as { id: string; society: string; batch: string; qty_g: number; status: string }[];
    if (!o) throw new HttpError(404, "No such order.");
    if (!canSeeSociety(s, o.society)) throw new HttpError(403, "That order belongs to another society.");
    if (o.status !== "placed") throw new HttpError(409, `Order is already ${o.status}.`);
    await sql()`update orders set status = 'fulfilled', updated_at = now() where id = ${id} and status = 'placed'`;
    await appendEvent(o.batch, { type: "order", actor: `${s.role}:${s.uid}`, payload: { order_id: id, qty_g: o.qty_g, kind: "sale", status: "fulfilled" } });
    return Response.json({ ok: true });
  } catch (e) { return errorResponse(e); }
}
