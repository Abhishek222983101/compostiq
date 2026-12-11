import { after } from "next/server";
import { getFleet } from "@/lib/server/repo";
import { tickSim } from "@/lib/server/sim";
import { errorResponse } from "@/lib/server/auth";

export const maxDuration = 60;
export async function GET(req: Request) {
  try {
    after(() => tickSim().catch((e) => console.error("tick", e)));
    const soc = new URL(req.url).searchParams.get("society");
    return Response.json(await getFleet(soc && /^[A-Z]{3}$/.test(soc) ? soc : null));
  } catch (e) { return errorResponse(e); }
}
