import { z } from "zod";
import { ulid } from "ulid";
import { errorResponse, HttpError, requireRole, canSeeSociety } from "@/lib/server/auth";
import { jsonBody } from "@/lib/server/guard";
import { sql } from "@/lib/server/db";
import { appendEvent } from "@/lib/server/chain-db";

const Sale = z.object({ kind: z.literal("sale"), listing: z.string().max(30), qty_g: z.number().int().min(100).max(1_000_000) });
const Reuse = z.object({ kind: z.literal("internal_reuse"), batch: z.string().max(20), qty_g: z.number().int().min(100).max(1_000_000) });

/** Buyers place sales. Society admins record internal reuse. Stock can never go negative: the listing decrement is conditional and the table has a CHECK. */
export async function POST(req: Request) {
  try {
    const raw = await jsonBody(req, 600);
    const db = sql();
    if ((raw as { kind?: string })?.kind === "internal_reuse") {
      const s = await requireRole("society_admin", "platform_admin");
      const p = Reuse.safeParse(raw);
      if (!p.success) throw new HttpError(400, "Choose a batch and a quantity.");
      const [b] = (await db`select code, society from batches where code = ${p.data.batch}`) as { code: string; society: string }[];
      if (!b) throw new HttpError(404, "No such batch.");
      if (!canSeeSociety(s, b.society)) throw new HttpError(403, "That batch belongs to another society.");
      const [stock] = (await db`select coalesce(sum(qty_g), 0)::int as g from bags where batch = ${b.code} and status = 'stock'`) as { g: number }[];
      if (p.data.qty_g > stock!.g) throw new HttpError(409, `Only ${stock!.g} g is in stock for reuse.`);
      let need = p.data.qty_g;
      const bags = (await db`select code, qty_g from bags where batch = ${b.code} and status = 'stock' order by code`) as { code: string; qty_g: number }[];
      const use: string[] = [];
      for (const x of bags) { if (need <= 0) break; use.push(x.code); need -= x.qty_g; }
      await db`update bags set status = 'reused' where code = any(${use}::text[])`;
      const id = ulid();
      await db`insert into orders (id, society, batch, qty_g, kind, status, placed_by) values (${id}, ${b.society}, ${b.code}, ${p.data.qty_g}, 'internal_reuse', 'fulfilled', ${s.uid})`;
      await appendEvent(b.code, { type: "order", actor: `${s.role}:${s.uid}`, payload: { order_id: id, qty_g: p.data.qty_g, kind: "internal_reuse", status: "fulfilled" } });
      return Response.json({ ok: true, id }, { status: 201 });
    }
    const s = await requireRole("buyer");
    const p = Sale.safeParse(raw);
    if (!p.success) throw new HttpError(400, "Choose a listing and a quantity of at least 100 g.");
    const [l] = (await db`select id, society, batch, qty_left_g from listings where id = ${p.data.listing} and status = 'open'`) as { id: string; society: string; batch: string; qty_left_g: number }[];
    if (!l) throw new HttpError(404, "That listing isn't open.");
    if (p.data.qty_g > l.qty_left_g) throw new HttpError(409, `Only ${l.qty_left_g} g left on this listing.`);
    const upd = await db`update listings set qty_left_g = qty_left_g - ${p.data.qty_g}, status = case when qty_left_g - ${p.data.qty_g} = 0 then 'sold_out' else status end where id = ${l.id} and qty_left_g >= ${p.data.qty_g} returning id`;
    if (!upd.length) throw new HttpError(409, "Someone else just bought that. Reload for the remaining quantity.");
    const id = ulid();
    try {
      // The demo buyer login is not one of the seeded buyer companies, so the order carries no buyer row (placed_by names the user).
      await db`insert into orders (id, listing, buyer, society, batch, qty_g, kind, status, placed_by) values (${id}, ${l.id}, ${null}, ${l.society}, ${l.batch}, ${p.data.qty_g}, 'sale', 'placed', ${s.uid})`;
      await appendEvent(l.batch, { type: "order", actor: `${s.role}:${s.uid}`, payload: { order_id: id, qty_g: p.data.qty_g, kind: "sale", status: "placed" } });
    } catch (e) {
      // never keep stock for an order that was not recorded
      await db`update listings set qty_left_g = qty_left_g + ${p.data.qty_g}, status = 'open' where id = ${l.id}`;
      await db`delete from orders where id = ${id}`;
      throw e;
    }
    return Response.json({ ok: true, id, qty_g: p.data.qty_g }, { status: 201 });
  } catch (e) { return errorResponse(e); }
}
