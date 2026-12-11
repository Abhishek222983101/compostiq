import { getMarket } from "@/lib/server/repo";
import { errorResponse } from "@/lib/server/auth";
export async function GET() { try { return Response.json(await getMarket()); } catch (e) { return errorResponse(e); } }
