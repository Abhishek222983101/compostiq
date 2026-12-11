import { z } from "zod";
import { ulid } from "ulid";
import { germinationIndex, gradeBatch } from "@ciq/engine";
import { errorResponse, HttpError } from "@/lib/server/auth";
import { batchFor, jsonBody } from "@/lib/server/guard";
import { sql } from "@/lib/server/db";
import { appendEvent } from "@/lib/server/chain-db";
import { toBytea } from "@/lib/server/crypto";

const Body = z.object({
  checklist: z.object({ colour: z.enum(["dark_brown", "light_brown", "other"]), smell: z.enum(["earthy", "sour", "ammonia", "none"]), texture: z.enum(["crumbly", "lumpy", "wet"]), temperature_ok: z.boolean(), no_visible_plastic: z.boolean() }),
  germination: z.object({ seeds: z.number().int().min(1).max(100), germ_sample: z.number().int().min(0).max(100), germ_control: z.number().int().min(1).max(100), root_sample_mm: z.number().min(0).max(200), root_control_mm: z.number().min(0.1).max(200) }).optional(),
  notes: z.string().max(500).optional(),
  photo: z.object({ mime: z.enum(["image/jpeg", "image/png", "image/webp"]), b64: z.string().max(540_000) }).optional(),
});
const magic = (b: Buffer, mime: string) => (mime === "image/jpeg" ? b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff : mime === "image/png" ? b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])) : b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP");

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params;
    const { session, batch } = await batchFor(code, "operator", "society_admin", "platform_admin");
    if (!["curing", "ready"].includes(batch.stage)) throw new HttpError(409, "Inspections happen while a batch is curing or ready.");
    const p = Body.safeParse(await jsonBody(req, 700_000));
    if (!p.success) throw new HttpError(400, "The inspection form is incomplete or has a value out of range.");
    const { checklist, germination, notes, photo } = p.data;
    const gi = germination ? germinationIndex(germination) : null;
    const checks = checklist.colour === "dark_brown" && checklist.smell === "earthy" && checklist.texture === "crumbly" && checklist.temperature_ok && checklist.no_visible_plastic;
    const result = checks ? "pass" : "fail"; // the form decides; a person cannot mark a failing checklist as a pass
    const id = ulid();
    const db = sql();
    await db`insert into inspections (id, batch, by_user, checklist, germination, result, notes, gi) values (${id}, ${batch.code}, ${session.uid}, ${JSON.stringify(checklist)}::jsonb, ${germination ? JSON.stringify(germination) : null}::jsonb, ${result}, ${notes ?? null}, ${gi})`;
    if (photo) {
      const buf = Buffer.from(photo.b64, "base64");
      if (buf.length > 400_000 || !magic(buf, photo.mime)) throw new HttpError(400, "That isn't a JPEG, PNG or WebP image under 400 KB.");
      await db`insert into inspection_photos (id, inspection, mime, data) values (${ulid()}, ${id}, ${photo.mime}, ${toBytea(buf)}::bytea)`;
    }
    const g = gradeBatch({ inspection_passed: result === "pass", gi, lab: null });
    await db`update batches set grade = ${g.grade} where code = ${batch.code}`;
    await appendEvent(batch.code, { type: "inspection", actor: `${session.role}:${session.uid}`, payload: { inspection_id: id, result, gi, grade: g.grade } });
    return Response.json({ ok: true, id, result, gi, grade: g.grade, evidence: g.evidence, note: g.note }, { status: 201 });
  } catch (e) { return errorResponse(e); }
}
