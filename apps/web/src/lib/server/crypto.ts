import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

function key(): Buffer {
  const k = process.env.UNIT_SECRET_KEY;
  if (!k || !/^[0-9a-f]{64}$/i.test(k)) throw new Error("UNIT_SECRET_KEY must be 64 hex chars");
  return Buffer.from(k, "hex");
}
/** AES-256-GCM: iv(12) | tag(16) | ciphertext. Unit secrets are needed in clear only to check an HMAC, so they are encrypted at rest, never hashed. */
export function encryptSecret(plain: string): Buffer {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), ct]);
}
export function decryptSecret(buf: Buffer | Uint8Array): string {
  const b = Buffer.from(buf);
  const d = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}
export const fingerprint = (secret: string) => createHash("sha256").update(secret).digest("hex").slice(0, 12);
export const newSecret = () => randomBytes(32).toString("hex");
export const toBytea = (b: Buffer) => `\\x${b.toString("hex")}`;
