import "server-only";
import { HttpError, requireRole, canSeeSociety } from "./auth";
import { sql } from "./db";
import type { Role, Session } from "@/lib/session";

export const UNIT_RE = /^[A-Z]{3}-[A-Z]$/;
export const BATCH_RE = /^[A-Z]{3}-[A-Z]-\d{4}$/;

export async function unitFor(code: string, ...roles: Role[]): Promise<{ session: Session; unit: { code: string; society: string; kind: string; profile: Record<string, unknown> } }> {
  const session = await requireRole(...roles);
  if (!UNIT_RE.test(code)) throw new HttpError(400, "Bad unit code.");
  const [u] = (await sql()`select code, society, kind, profile from units where code = ${code}`) as { code: string; society: string; kind: string; profile: Record<string, unknown> }[];
  if (!u) throw new HttpError(404, "No such unit.");
  if (!canSeeSociety(session, u.society)) throw new HttpError(403, "That unit belongs to another society.");
  return { session, unit: u };
}

export async function batchFor(code: string, ...roles: Role[]) {
  const session = await requireRole(...roles);
  if (!BATCH_RE.test(code)) throw new HttpError(400, "Bad batch code.");
  const [b] = (await sql()`select code, society, unit, stage, phase, state, grade, head_seq from batches where code = ${code}`) as { code: string; society: string; unit: string; stage: string; phase: string | null; state: Record<string, any>; grade: string | null; head_seq: number }[]; // eslint-disable-line @typescript-eslint/no-explicit-any
  if (!b) throw new HttpError(404, "No such batch.");
  if (!canSeeSociety(session, b.society)) throw new HttpError(403, "That batch belongs to another society.");
  return { session, batch: b };
}

export async function jsonBody<T>(req: Request, max = 600_000): Promise<unknown> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > max) throw new HttpError(413, "Request too large.");
  const text = await req.text();
  if (text.length > max) throw new HttpError(413, "Request too large.");
  try { return JSON.parse(text) as T; } catch { throw new HttpError(400, "Body must be JSON."); }
}
