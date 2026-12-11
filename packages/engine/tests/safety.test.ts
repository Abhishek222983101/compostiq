import { describe, expect, it } from "vitest";
import { decide, onEvent, type SafetyState } from "../src";
import vectors from "../src/safety-vectors.json";

const base = (over: object) => ({ ...vectors.defaults, ...over }) as SafetyState;
describe("safety vectors (shared with the C++ firmware)", () => {
  for (const v of vectors.decide) it(`${v.id} ${v.name}`, () => { const d = decide(base(v.state), v.req as never); expect(d.allow).toBe(v.expect.allow); if (!v.expect.allow) expect((d as { reason: string }).reason).toBe(v.expect.reason); });
  for (const v of vectors.events) it(`${v.id} ${v.name}`, () => { const r = onEvent(base(v.state), v.event as never); expect(r.stop).toBe(v.expect.stop); if (v.expect.stop) { expect(r.reason).toBe((v.expect as { reason: string }).reason); expect(r.within_ms).toBe((v.expect as { within_ms: number }).within_ms); } });
});
