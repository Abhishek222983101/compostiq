import { describe, expect, it } from "vitest";
import { defaultParams, detectPhase, runBatch, senseSim, estimateMaturity, type Sample } from "../src";

const T0 = Date.UTC(2026, 11, 1, 3, 0, 0);
const toSamples = (hist: ReturnType<typeof runBatch>, p: ReturnType<typeof defaultParams>, upto: number): Sample[] =>
  hist.slice(0, upto).map(({ s }) => { const r = senseSim(p, s); return { ts: s.ms, core: r.t_core, amb: r.t_amb, moist: r.truth.moisture }; });

describe("simulated batch behaves like compost", () => {
  const p = defaultParams(7, T0);
  const hist = runBatch(p, 24 * 24);
  it("peaks in the thermophilic range and stays hot for days", () => {
    const peak = Math.max(...hist.map((h) => h.s.T));
    const hot = hist.filter((h) => h.s.T >= 55).length;
    console.log("peak", peak.toFixed(1), "hours>=55", hot, "final dT", (hist[hist.length - 1]!.s.T - 28).toFixed(1), "final moist", hist[hist.length - 1]!.s.water_kg);
    expect(peak).toBeGreaterThan(52);
    expect(peak).toBeLessThan(68);
    expect(hot).toBeGreaterThan(72);
  });
  it("cools to near ambient by the end", () => {
    const last = hist[hist.length - 1]!.s;
    expect(last.T - 28).toBeLessThan(6);
  });
  it("is deterministic for a seed", () => {
    const again = runBatch(p, 100);
    expect(again[99]!.s.T).toBe(hist[99]!.s.T);
  });
  it("phase detector walks meso -> thermo -> cooling -> curing", () => {
    const seen: string[] = [];
    for (let h = 12; h <= hist.length; h += 12) { const ph = detectPhase(toSamples(hist, p, h)).phase; if (seen[seen.length - 1] !== ph) seen.push(ph); }
    console.log(seen.join(" > "));
    expect(seen).toEqual(["mesophilic", "thermophilic", "cooling", "curing"]);
  });
  it("estimate is a labelled range with reasons and shrinks as the batch ages", () => {
    const e1 = estimateMaturity({ samples: toSamples(hist, p, 24 * 6), phase: detectPhase(toSamples(hist, p, 24 * 6)), now_ms: hist[24 * 6 - 1]!.s.ms });
    const e2 = estimateMaturity({ samples: toSamples(hist, p, 24 * 12), phase: detectPhase(toSamples(hist, p, 24 * 12)), now_ms: hist[24 * 12 - 1]!.s.ms });
    console.log(JSON.stringify(e1.days_to_ready), JSON.stringify(e2.days_to_ready), e1.progress.mid, e2.progress.mid);
    expect(e1.kind).toBe("estimate");
    expect(e1.reasons.length).toBeGreaterThanOrEqual(3);
    expect(e2.progress.mid).toBeGreaterThan(e1.progress.mid);
    expect(e2.days_to_ready!.mid).toBeLessThan(e1.days_to_ready!.mid);
    expect(e1.days_to_ready!.mid).toBeGreaterThan(3);
    expect(e1.days_to_ready!.low).toBeLessThanOrEqual(e1.days_to_ready!.high);
  });
});
