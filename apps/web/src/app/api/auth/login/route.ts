import { z } from "zod";
import { COOKIE, DEMO_USERS, ROLES, SESSION_TTL_S, signSession } from "@/lib/session";

const Body = z.object({ role: z.enum(ROLES) });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Pick one of the four roles." }, { status: 400 });
  const token = await signSession(DEMO_USERS[parsed.data.role]);
  const res = Response.json({ ok: true, user: DEMO_USERS[parsed.data.role] });
  res.headers.append("Set-Cookie", `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_S}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`);
  return res;
}
