import { z } from "zod";
import { ulid } from "ulid";
import { CAPS, MAX_STIR_SECONDS, decide, BAND } from "@ciq/engine";
import { errorResponse, HttpError } from "@/lib/server/auth";
import { jsonBody, unitFor } from "@/lib/server/guard";
import { sql } from "@/lib/server/db";

const Body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("spray"), ml: z.number().int().min(50).max(CAPS.water_per_cycle_l * 1000) }),
  z.object({ kind: z.literal("stir"), secs: z.number().int().min(5).max(MAX_STIR_SECONDS) }),
]);

/** Operators ask; the unit decides. The same caps are checked here (so a refused command is never queued) and again by the firmware. */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params;
    const { session, unit } = await unitFor(code, "operator", "society_admin", "platform_admin");
    const p = Body.safeParse(await jsonBody(req, 2000));
    if (!p.success) throw new HttpError(400, "Spray 50 to 1500 ml, or stir 5 to 180 s.");
    const db = sql();
    const [b] = (await db`select code, phase, state from batches where unit = ${unit.code} and stage in ('active','curing','ready') order by opened_at desc limit 1`) as { code: string; state: { core_c?: number; moisture_pct?: number } }[];
    if (!b) throw new HttpError(409, "This unit has no active batch.");
    const [w] = (await db`select coalesce(sum((payload->>'ml')::float8), 0) / 1000 as l from batch_events where batch = ${b.code} and type = 'spray_done' and ts > now() - interval '24 hours'`) as { l: number }[];
    const [q] = (await db`select coalesce(sum((params->>'ml')::float8), 0) / 1000 as l from commands where unit = ${unit.code} and kind = 'spray' and status in ('queued','sent','started') and expires_at > now()`) as { l: number }[];
    const d = decide({ lid: "closed", estop: false, tank_l: 5, water_today_l: Number(w?.l ?? 0) + Number(q?.l ?? 0), core_c: b.state.core_c ?? null, moisture_pct: b.state.moisture_pct ?? null, online: true, running: null, motor_ma: 0, stall_ma: 2500, stall_ms: 0 }, p.data.kind === "spray" ? { kind: "spray", ml: p.data.ml } : { kind: "stir", secs: p.data.secs });
    if (!d.allow) throw new HttpError(422, `Refused before sending: ${d.reason}.`);
    const id = ulid();
    await db`insert into commands (id, unit, batch, kind, params, requested_by, expires_at) values (${id}, ${unit.code}, ${b.code}, ${p.data.kind}, ${JSON.stringify(p.data.kind === "spray" ? { ml: p.data.ml } : { secs: p.data.secs })}::jsonb, ${session.uid}, now() + (select make_interval(secs => greatest(600, 2 * interval_s + 120)) from units where code = ${unit.code}))`;
    void BAND;
    return Response.json({ ok: true, id, expires_in_s: 600 }, { status: 201 });
  } catch (e) { return errorResponse(e); }
}
