import { listBatches } from "@/lib/server/repo";
import { errorResponse } from "@/lib/server/auth";
export async function GET() { try { return Response.json({ rows: await listBatches() }); } catch (e) { return errorResponse(e); } }
