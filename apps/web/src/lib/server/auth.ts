import "server-only";
import { cookies } from "next/headers";
import { COOKIE, readSession, type Role, type Session } from "@/lib/session";

export async function getSession(): Promise<Session | null> {
  return readSession((await cookies()).get(COOKIE)?.value);
}

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

/** Every write route and server action calls this first. Throws HttpError(401|403). */
export async function requireRole(...roles: Role[]): Promise<Session> {
  const s = await getSession();
  if (!s) throw new HttpError(401, "Sign in first.");
  if (!roles.includes(s.role)) throw new HttpError(403, `This needs the ${roles.join(" or ")} role.`);
  return s;
}

/** Society scoping: platform admins see everything; others only their own society. */
export function canSeeSociety(s: Session | null, society: string): boolean {
  if (!s) return false;
  return s.role === "platform_admin" || s.society === society;
}
export async function requireSociety(society: string, ...roles: Role[]): Promise<Session> {
  const s = await requireRole(...roles);
  if (!canSeeSociety(s, society)) throw new HttpError(403, "That society isn't yours.");
  return s;
}

export function errorResponse(e: unknown): Response {
  if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
  console.error(e);
  return Response.json({ error: "Something went wrong. Try again." }, { status: 500 });
}
