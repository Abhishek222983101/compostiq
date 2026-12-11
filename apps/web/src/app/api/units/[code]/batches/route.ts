import { z } from "zod";
import { defaultParams, initSim } from "@ciq/engine";
import { errorResponse, HttpError } from "@/lib/server/auth";
import { jsonBody, unitFor } from "@/lib/server/guard";
import { sql } from "@/lib/server/db";
import { appendEvent } from "@/lib/server/chain-db";

const Body = z.object({ source: z.string().trim().min(2).max(40), start_mass_g: z.number().int().min(500).max(30000).optional() });
/** Starts the next batch on a unit that has none active. A simulated unit gets a fresh simulated batch. */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params;
    const { session, unit } = await unitFor(code, "operator", "society_admin", "platform_admin");
    const p = Body.safeParse(await jsonBody(req, 400));
    if (!p.success) throw new HttpError(400, "Say where the waste comes from (2 to 40 characters).");
    const db = sql();
    const [open] = (await db`select code from batches where unit = ${unit.code} and stage in ('active','curing','ready')`) as { code: string }[];
    if (open) throw new HttpError(409, `${open.code} is still open on this unit. Finish and harvest it first.`);
    const [n] = (await db`select coalesce(max(substring(code from '\\d+$')::int), 0) + 1 as n from batches where unit = ${unit.code}`) as { n: number }[];
    const batchCode = `${unit.code}-${String(n!.n).padStart(4, "0")}`;
    const now = Date.now();
    const mass = p.data.start_mass_g ?? 8000;
    await db`insert into batches (code, society, unit, stage, source, start_mass_g, opened_at, intake_closed_at, sim) values (${batchCode}, ${unit.society}, ${unit.code}, 'active', ${p.data.source}, ${mass}, ${new Date(now).toISOString()}::timestamptz, ${new Date(now).toISOString()}::timestamptz, ${unit.kind !== "real"})`;
    await appendEvent(batchCode, { type: "batch_opened", actor: `${session.role}:${session.uid}`, payload: { unit: unit.code, society: unit.society, source: p.data.source, simulated: unit.kind !== "real" } });
    await appendEvent(batchCode, { type: "intake_closed", actor: `${session.role}:${session.uid}`, payload: { start_mass_g: mass } });
    if (unit.kind === "simulated") {
      const params2 = defaultParams(Math.floor(now / 1000) % 100000, now, { start_mass_kg: mass / 1000 });
      const sim = { ...(unit.profile as { sim: object }).sim, params: params2, state: initSim(params2), faults: {} };
      await db`update units set profile = jsonb_set(profile, '{sim}', ${JSON.stringify(sim)}::jsonb), ticked_at = null where code = ${unit.code}`;
    }
    return Response.json({ ok: true, batch: batchCode }, { status: 201 });
  } catch (e) { return errorResponse(e); }
}
