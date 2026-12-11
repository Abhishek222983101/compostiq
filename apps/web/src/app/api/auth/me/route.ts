import { getSession } from "@/lib/server/auth";
export async function GET() {
  const s = await getSession();
  return Response.json({ session: s ? { role: s.role, name: s.name, society: s.society } : null });
}
