import { after } from "next/server";
import { tickSim } from "@/lib/server/sim";
import { getUnit } from "@/lib/server/repo";
import { errorResponse } from "@/lib/server/auth";
import { UNIT_RE } from "@/lib/server/guard";
export const maxDuration = 60;
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    after(() => tickSim().catch((e) => console.error("tick", e)));
    const { code } = await params;
    if (!UNIT_RE.test(code)) return Response.json({ error: "Bad unit code." }, { status: 400 });
    const d = await getUnit(code);
    return d ? Response.json(d) : Response.json({ error: "No such unit." }, { status: 404 });
  } catch (e) { return errorResponse(e); }
}
