import { describe, expect, it } from "vitest";
import { GENESIS, canonical, makeEvent, verifyChain, hashEvent, signIngest, verifyIngest, type StoredEvent, type ChainEvent } from "../src";

async function build(n: number): Promise<StoredEvent[]> {
  const out: StoredEvent[] = []; let prev = GENESIS;
  for (let i = 1; i <= n; i++) {
    const ev: ChainEvent = { batch: "PWI-A-0001", seq: i, ts: new Date(Date.UTC(2026, 11, 1, i)).toISOString(), type: i === 1 ? "batch_opened" : "readings_hour", actor: "unit:PWI-A", payload: { i, t: 41.5 + i, nested: { b: 2, a: 1 } } };
    const s = await makeEvent(prev, ev); out.push(s); prev = s.hash;
  }
  return out;
}

describe("canonical()", () => {
  it("sorts keys and drops whitespace", () => expect(canonical({ b: 1, a: [2, { d: 4, c: 3 }] })).toBe('{"a":[2,{"c":3,"d":4}],"b":1}'));
  it("ignores undefined, rejects non-finite", () => { expect(canonical({ a: undefined, b: 1 })).toBe('{"b":1}'); expect(() => canonical({ a: NaN })).toThrow(); });
});
describe("passport chain", () => {
  it("verifies an untouched chain", async () => { const r = await verifyChain(await build(12)); expect(r.ok).toBe(true); });
  it("catches an edited payload at that exact seq", async () => {
    const ev = await build(12); ev[6]!.payload = { ...ev[6]!.payload, t: 99 };
    const r = await verifyChain(ev); expect(r).toMatchObject({ ok: false, brokenAt: 7, reason: "hash_mismatch" });
  });
  it("catches a re-hashed edit (attacker fixes that hash) at the next link", async () => {
    const ev = await build(12); ev[3]!.payload = { x: 1 }; ev[3]!.hash = await hashEvent(ev[3]!.prev_hash, ev[3]!);
    const r = await verifyChain(ev); expect(r).toMatchObject({ ok: false, brokenAt: 5, reason: "prev_hash_mismatch" });
  });
  it("catches a deleted event", async () => { const ev = await build(8); ev.splice(4, 1); expect(await verifyChain(ev)).toMatchObject({ ok: false, brokenAt: 5, reason: "seq_gap" }); });
  it("catches reordering and an empty chain", async () => { const ev = await build(5); [ev[1], ev[2]] = [ev[2]!, ev[1]!]; expect((await verifyChain(ev)).ok).toBe(false); expect((await verifyChain([])).ok).toBe(false); });
  it("same event hashes to the same bytes regardless of key order", async () => {
    const a = { batch: "B", seq: 1, ts: "t", type: "x", actor: "a", payload: { z: 1, y: 2 } };
    const b = { batch: "B", seq: 1, ts: "t", type: "x", actor: "a", payload: { y: 2, z: 1 } };
    expect(await hashEvent(GENESIS, a)).toBe(await hashEvent(GENESIS, b));
  });
});
describe("ingest signature", () => {
  const secret = "s".repeat(64), body = JSON.stringify({ unit: "PWI-A", seq_from: 1 });
  const now = 1_800_000_000;
  it("accepts a good signature", async () => { const sig = await signIngest(secret, "PWI-A", now, body); expect(await verifyIngest(secret, "PWI-A", now, body, sig, now)).toEqual({ ok: true }); });
  it("rejects a flipped byte in the body", async () => { const sig = await signIngest(secret, "PWI-A", now, body); expect(await verifyIngest(secret, "PWI-A", now, body.replace("1", "2"), sig, now)).toEqual({ ok: false, reason: "bad_sig" }); });
  it("rejects another unit's signature and a wrong secret", async () => {
    const sig = await signIngest(secret, "PWI-A", now, body);
    expect((await verifyIngest(secret, "GKP-B", now, body, sig, now)).ok).toBe(false);
    expect((await verifyIngest("x".repeat(64), "PWI-A", now, body, sig, now)).ok).toBe(false);
  });
  it("rejects stale and future timestamps", async () => {
    const sig = await signIngest(secret, "PWI-A", now, body);
    expect(await verifyIngest(secret, "PWI-A", now, body, sig, now + 301)).toEqual({ ok: false, reason: "ts_window" });
    expect(await verifyIngest(secret, "PWI-A", now, body, sig, now - 301)).toEqual({ ok: false, reason: "ts_window" });
  });
});
