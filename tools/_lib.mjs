// Shared helpers for the CompostIQ ops tools. Plain Node 22, no dependencies. Never prints secrets except where the command's purpose is to hand one over once.
import { createHash, createHmac, randomBytes } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export function loadEnv() {
  const f = join(root, ".env");
  if (!existsSync(f)) return;
  for (const line of readFileSync(f, "utf8").split("\n")) { const m = line.match(/^([A-Z0-9_]+)=(.*)$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2]; }
}
export const sha256 = (s) => createHash("sha256").update(s).digest("hex");
export const hmac = (secret, msg) => createHmac("sha256", secret).update(msg).digest("hex");
export const newSecret = () => randomBytes(32).toString("hex");
export const APP = process.env.APP_URL ?? "http://localhost:3000";

/** Same canonical JSON as packages/engine/src/chain.ts: sorted keys, no whitespace, undefined dropped. */
export function canonical(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map((x) => canonical(x === undefined ? null : x)).join(",")}]`;
  return `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(",")}}`;
}
export const GENESIS = "0".repeat(64);
export const hashEvent = (prev, e) => sha256(`${prev}\n${canonical({ batch: e.batch, seq: e.seq, ts: e.ts, type: e.type, actor: e.actor, payload: e.payload })}`);
