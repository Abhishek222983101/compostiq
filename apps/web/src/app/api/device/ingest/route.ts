import { after } from "next/server";
import { handleIngest, afterIngest, MAX_BODY } from "@/lib/server/ingest";
import { allow } from "@/lib/server/ratelimit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const unit = req.headers.get("x-ciq-unit");
  if (!allow(`ip:${ip}`, 90) || (unit && !allow(`unit:${unit}`, 60))) return Response.json({ error: "Too many requests." }, { status: 429, headers: { "retry-after": "30" } });
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_BODY) return Response.json({ error: "Body too large." }, { status: 413 });
  const raw = await req.text();
  const headers = { "user-agent": (req.headers.get("user-agent") ?? "").slice(0, 80), ip };
  const r = await handleIngest(raw, { unit, ts: Number(req.headers.get("x-ciq-timestamp")), sig: req.headers.get("x-ciq-signature") }, headers);
  if (r.status === 200 && unit) after(() => afterIngest(unit));
  return Response.json(r.body, { status: r.status });
}
