import { getImpact } from "@/lib/server/repo";
import { errorResponse } from "@/lib/server/auth";
export async function GET() { try { return Response.json(await getImpact()); } catch (e) { return errorResponse(e); } }
