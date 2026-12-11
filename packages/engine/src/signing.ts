import { hmacSha256Hex, safeEqual, sha256Hex } from "./hash";

/** Device request signature: HMAC-SHA256(secret, `${unit}.${timestamp}.${sha256(body)}`). Headers: X-CIQ-Unit, X-CIQ-Timestamp, X-CIQ-Signature: v1=<hex>. */
export const SIG_WINDOW_S = 300;
export async function signIngest(secret: string, unit: string, tsSeconds: number, rawBody: string): Promise<string> {
  return `v1=${await hmacSha256Hex(secret, `${unit}.${tsSeconds}.${await sha256Hex(rawBody)}`)}`;
}
export async function verifyIngest(secret: string, unit: string, tsSeconds: number, rawBody: string, header: string, nowS = Math.floor(Date.now() / 1000)) {
  if (Math.abs(nowS - tsSeconds) > SIG_WINDOW_S) return { ok: false as const, reason: "ts_window" as const };
  const expect = await signIngest(secret, unit, tsSeconds, rawBody);
  return safeEqual(expect, header) ? { ok: true as const } : { ok: false as const, reason: "bad_sig" as const };
}
