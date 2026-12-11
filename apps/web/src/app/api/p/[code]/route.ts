import { getPassport } from "@/lib/server/repo";
import { errorResponse } from "@/lib/server/auth";
import { BATCH_RE } from "@/lib/server/guard";
/** Public passport JSON: the whole hash chain plus the story. This is what the browser verifies and what tools/verify.mjs reads. */
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params;
    if (!BATCH_RE.test(code)) return Response.json({ error: "Bad batch code." }, { status: 400 });
    const d = await getPassport(code);
    return d ? Response.json(d, { headers: { "cache-control": "public, s-maxage=10, stale-while-revalidate=30" } }) : Response.json({ error: "No such batch." }, { status: 404 });
  } catch (e) { return errorResponse(e); }
}
