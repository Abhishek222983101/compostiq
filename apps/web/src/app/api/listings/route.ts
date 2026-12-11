import { z } from "zod";
import { ulid } from "ulid";
import { gradeBatch, priceBand } from "@ciq/engine";
import { errorResponse, HttpError } from "@/lib/server/auth";
import { batchFor, jsonBody } from "@/lib/server/guard";
import { sql } from "@/lib/server/db";
import { appendEvent } from "@/lib/server/chain-db";
import { PRICE_TABLE } from "@/lib/server/repo";

const Body = z.object({ batch: z.string().max(20), bags: z.array(z.string().max(30)).min(1).max(8) });
export async function POST(req: Request) {
  try {
    const b = Body.safeParse(await jsonBody(req, 1000));
    if (!b.success) throw new HttpError(400, "Choose a batch and at least one bag.");
    const { session, batch } = await batchFor(b.data.batch, "society_admin", "platform_admin");
    if (batch.stage !== "packaged") throw new HttpError(409, "List bags after the batch is packaged.");
    const db = sql();
    const [i] = (await db`select result, gi, lab from inspections where batch = ${batch.code} order by created_at desc limit 1`) as { result: string; gi: number | null; lab: { meets_fco: boolean; fco_version: string; lab_name: string } | null }[];
    const g = gradeBatch({ inspection_passed: i?.result === "pass", gi: i?.gi ?? null, lab: i?.lab ?? null });
    if (!g.listable || (g.grade !== "A" && g.grade !== "B")) throw new HttpError(422, g.note);
    const bags = (await db`select code, qty_g from bags where batch = ${batch.code} and status = 'stock' and code = any(${b.data.bags}::text[])`) as { code: string; qty_g: number }[];
    if (bags.length !== new Set(b.data.bags).size) throw new HttpError(409, "One of those bags isn't in stock.");
    const total = bags.reduce((a, x) => a + x.qty_g, 0);
    const band = priceBand(g.grade, PRICE_TABLE)!;
    const id = ulid();
    await db`insert into listings (id, society, batch, grade, qty_g, qty_left_g, price_low, price_high) values (${id}, ${batch.society}, ${batch.code}, ${g.grade}, ${total}, ${total}, ${band.low}, ${band.high})`;
    await db`update bags set status = 'listed' where code = any(${bags.map((x) => x.code)}::text[])`;
    await appendEvent(batch.code, { type: "listed", actor: `${session.role}:${session.uid}`, payload: { listing_id: id, grade: g.grade, qty_g: total, price_band_inr_per_kg: { low: band.low, high: band.high, verified: band.verified } } });
    return Response.json({ ok: true, id, grade: g.grade, qty_g: total, band }, { status: 201 });
  } catch (e) { return errorResponse(e); }
}
