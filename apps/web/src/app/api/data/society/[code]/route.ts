import { getSociety } from "@/lib/server/repo";
import { errorResponse, requireSociety } from "@/lib/server/auth";
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params;
    if (!/^[A-Z]{3}$/.test(code)) return Response.json({ error: "Bad society code." }, { status: 400 });
    await requireSociety(code, "operator", "society_admin", "platform_admin");
    const d = await getSociety(code);
    return d ? Response.json(d) : Response.json({ error: "No such society." }, { status: 404 });
  } catch (e) { return errorResponse(e); }
}
