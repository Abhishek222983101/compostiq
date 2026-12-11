import { sha256Hex } from "./hash";

/** The Batch Passport. hash_n = SHA-256(prev_hash + "\n" + canonical(event)). Same bytes in the browser and on the server. */
export const GENESIS = "0".repeat(64);

export type ChainEvent = {
  batch: string;
  seq: number;
  ts: string; // ISO-8601 UTC, millisecond precision
  type: string;
  actor: string;
  payload: Record<string, unknown>;
};
export type StoredEvent = ChainEvent & { prev_hash: string; hash: string };

/** Canonical JSON: sorted keys, no whitespace, no undefined. Numbers use JSON's shortest form. */
export function canonical(value: unknown): string {
  if (value === null || typeof value !== "object") {
    if (typeof value === "number" && !Number.isFinite(value)) throw new Error("canonical: non-finite number");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map((v) => canonical(v === undefined ? null : v)).join(",")}]`;
  const o = value as Record<string, unknown>;
  return `{${Object.keys(o)
    .filter((k) => o[k] !== undefined)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`)
    .join(",")}}`;
}

export async function hashEvent(prevHash: string, ev: ChainEvent): Promise<string> {
  return sha256Hex(`${prevHash}\n${canonical({ batch: ev.batch, seq: ev.seq, ts: ev.ts, type: ev.type, actor: ev.actor, payload: ev.payload })}`);
}

export async function makeEvent(prevHash: string, ev: ChainEvent): Promise<StoredEvent> {
  return { ...ev, prev_hash: prevHash, hash: await hashEvent(prevHash, ev) };
}

export type VerifyResult =
  | { ok: true; count: number; head: string }
  | { ok: false; count: number; brokenAt: number; reason: "prev_hash_mismatch" | "hash_mismatch" | "seq_gap" | "empty"; expected?: string; found?: string };

/** Walk the chain from genesis. Reports the exact seq where it breaks. */
export async function verifyChain(events: StoredEvent[], onStep?: (seq: number) => void): Promise<VerifyResult> {
  if (events.length === 0) return { ok: false, count: 0, brokenAt: 0, reason: "empty" };
  let prev = GENESIS;
  let expectSeq = 1;
  for (const e of events) {
    if (e.seq !== expectSeq) return { ok: false, count: expectSeq - 1, brokenAt: expectSeq, reason: "seq_gap", expected: String(expectSeq), found: String(e.seq) };
    if (e.prev_hash !== prev) return { ok: false, count: e.seq - 1, brokenAt: e.seq, reason: "prev_hash_mismatch", expected: prev, found: e.prev_hash };
    const h = await hashEvent(prev, e);
    if (h !== e.hash) return { ok: false, count: e.seq - 1, brokenAt: e.seq, reason: "hash_mismatch", expected: h, found: e.hash };
    prev = e.hash;
    expectSeq++;
    onStep?.(e.seq);
  }
  return { ok: true, count: events.length, head: prev };
}
