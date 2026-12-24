import { after } from "next/server";
import { tickSim } from "@/lib/server/sim";
import { listBatches } from "@/lib/server/repo";
import { errorResponse } from "@/lib/server/auth";
export const maxDuration = 60;
export async function GET() { try { after(() => tickSim().catch((e) => console.error("tick", e))); return Response.json({ rows: await listBatches() }); } catch (e) { return errorResponse(e); } }
