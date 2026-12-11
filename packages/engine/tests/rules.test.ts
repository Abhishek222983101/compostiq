import { describe, expect, it } from "vitest";
import { recommend, BAND, CAPS, calibrateReading, DEFAULT_CAL, detectAnomalies, stirDue, gradeBatch, germinationIndex, priceBand, matchBuyers, co2eAvoided, estimateMaturity, detectPhase, IngestBody, type R } from "../src";

describe("moisture maths", () => {
  it("water W = M(t-m)/(1-t): 8 kg at 38 % to 55 % needs 3.02 L (capped at 1.5)", () => {
    const r = recommend({ wet_mass_kg: 8, moisture_pct: 38 });
    expect(r.formula.result).toBeCloseTo((8 * (0.55 - 0.38)) / 0.45, 2);
    expect(r.amount).toBe(CAPS.water_per_cycle_l); expect(r.capped).toBe(true); expect(r.kind).toBe("water");
  });
  it("one round of water gets closer to the band", () => { const r = recommend({ wet_mass_kg: 8, moisture_pct: 38 }); expect(r.expected_moisture).toBeGreaterThan(38); expect(r.expected_moisture).toBeLessThan(BAND.target); });
  it("uncapped case lands exactly on target", () => { const r = recommend({ wet_mass_kg: 4, moisture_pct: 50.5 }); expect(r.kind).toBe("none"); const q = recommend({ wet_mass_kg: 4, moisture_pct: 48 }); expect(q.capped).toBe(false); expect(q.expected_moisture).toBeCloseTo(55, 0); });
  it("dry matter D = M(m-t)/(t-d) for a too-wet batch", () => { const r = recommend({ wet_mass_kg: 6, moisture_pct: 68 }); expect(r.kind).toBe("dry"); expect(r.formula.result).toBeCloseTo((6 * (0.68 - 0.55)) / (0.55 - 0.1), 2); });
  it("respects the daily cap and refuses to water a too-hot batch", () => {
    expect(recommend({ wet_mass_kg: 8, moisture_pct: 38, water_used_today_l: 2.5 }).amount).toBe(0.5);
    expect(recommend({ wet_mass_kg: 8, moisture_pct: 38, water_used_today_l: 3 }).amount).toBe(0);
    expect(recommend({ wet_mass_kg: 8, moisture_pct: 38, core_c: 67 }).kind).toBe("none");
  });
});
describe("calibration and sentinels", () => {
  it("never reports 85 or -127 as a temperature", () => {
    const base = { seq: 1, ts: 1, moist_raw: 2000, weight_raw: 600000, lid: "closed" as const };
    expect(calibrateReading({ ...base, t_core: 85, t_amb: 28 }).t_core).toBeNull();
    const c = calibrateReading({ ...base, t_core: -127, t_amb: 28 }); expect(c.t_core).toBeNull(); expect(c.flags).toContain("core_sentinel");
    expect(calibrateReading({ ...base, t_core: 41.2, t_amb: 28 }).t_core).toBeCloseTo(41.2);
    expect(calibrateReading({ ...base, t_core: 40, t_amb: 28 }, { ...DEFAULT_CAL, temp_core_offset: -0.4 }).t_core).toBeCloseTo(39.6);
  });
});
describe("ingest schema", () => {
  const r = (seq: number) => ({ seq, ts: 1_800_000_000 + seq, t_core: 40, t_amb: 28, moist_raw: 2000, weight_raw: 1000, lid: "closed" });
  it("accepts consecutive readings", () => expect(IngestBody.safeParse({ unit: "PWI-A", fw: "0.1", seq_from: 5, seq_to: 6, readings: [r(5), r(6)] }).success).toBe(true));
  it("rejects a gap inside the batch, a bad unit code and a lying range", () => {
    expect(IngestBody.safeParse({ unit: "PWI-A", fw: "0.1", seq_from: 5, seq_to: 7, readings: [r(5), r(7)] }).success).toBe(false);
    expect(IngestBody.safeParse({ unit: "'; DROP", fw: "0.1", seq_from: 1, seq_to: 1, readings: [r(1)] }).success).toBe(false);
    expect(IngestBody.safeParse({ unit: "PWI-A", fw: "0.1", seq_from: 1, seq_to: 9, readings: [r(1)] }).success).toBe(false);
  });
});
const now = Date.UTC(2026, 11, 10, 12);
const mk = (over: Partial<R>, i: number): R => ({ ts: now - (200 - i) * 60_000, core: 55, amb: 29, moist: 55, weight_g: 8000, ...over });
const base = (recent: R[], extra = {}) => ({ now_ms: now, kind: "simulated" as const, interval_s: 600, last_seen_ms: now - 60_000, recent, phase: "thermophilic" as const, age_h: 100, intake_recent: false, moisture_band: { low: 50, high: 60 }, ...extra });
const codes = (a: ReturnType<typeof detectAnomalies>) => a.map((x) => x.code);
describe("anomaly rules", () => {
  const wiggle = (i: number) => 55 + Math.sin(i / 3) * 0.8;
  const healthy = Array.from({ length: 200 }, (_, i) => mk({ core: wiggle(i), moist: 55 + Math.sin(i / 5) * 0.4 }, i));
  it("healthy batch raises nothing", () => expect(detectAnomalies(base(healthy))).toEqual([]));
  it("sentinel flag", () => expect(codes(detectAnomalies(base([...healthy.slice(0, -1), mk({ core: null, flags: ["core_sentinel"] }, 199)])))).toContain("TEMP_SENTINEL"));
  it("flatline core", () => expect(codes(detectAnomalies(base(Array.from({ length: 200 }, (_, i) => mk({ core: 50 }, i)))))).toContain("FLATLINE"));
  it("too hot / too wet / too dry", () => {
    expect(codes(detectAnomalies(base([...healthy.slice(0, -1), mk({ core: 72 }, 199)])))).toContain("TOO_HOT");
    expect(codes(detectAnomalies(base([...healthy.slice(0, -1), mk({ core: wiggle(199), moist: 70 }, 199)])))).toContain("TOO_WET");
    expect(codes(detectAnomalies(base([...healthy.slice(0, -1), mk({ core: wiggle(199), moist: 38 }, 199)])))).toContain("TOO_DRY");
  });
  it("stale then offline", () => {
    expect(codes(detectAnomalies(base(healthy, { last_seen_ms: now - 4 * 3600_000 })))).toContain("OFFLINE");
    expect(codes(detectAnomalies(base(healthy, { last_seen_ms: now - 70 * 60_000 })))).toContain("OFFLINE");
    expect(codes(detectAnomalies(base(healthy, { last_seen_ms: now - 40 * 60_000 })))).toContain("STALE");
  });
  it("weight jump only when no intake was logged", () => {
    const j = [...healthy.slice(0, -2), mk({ weight_g: 8000, core: wiggle(198) }, 198), mk({ weight_g: 9200, core: wiggle(199) }, 199)];
    expect(codes(detectAnomalies(base(j)))).toContain("WEIGHT_JUMP");
    expect(codes(detectAnomalies(base(j, { intake_recent: true })))).not.toContain("WEIGHT_JUMP");
  });
  it("every anomaly carries a suggested action", () => { for (const a of detectAnomalies(base([...healthy.slice(0, -1), mk({ core: 72, moist: 70 }, 199)]))) expect(a.suggested.length).toBeGreaterThan(20); });
});
describe("stir schedule", () => {
  it("due by phase interval; urgent when too hot", () => {
    const t = Date.UTC(2026, 11, 1);
    expect(stirDue({ phase: "thermophilic", last_stir_ms: t, now_ms: t + 13 * 3600_000, core_c: 58, opened_ms: t }).due).toBe(true);
    expect(stirDue({ phase: "thermophilic", last_stir_ms: t, now_ms: t + 5 * 3600_000, core_c: 58, opened_ms: t }).due).toBe(false);
    expect(stirDue({ phase: "thermophilic", last_stir_ms: t, now_ms: t + 1 * 3600_000, core_c: 67, opened_ms: t })).toMatchObject({ due: true, urgent: true });
  });
});
describe("grade, price, match, impact", () => {
  it("no grade without an inspection; B needs GI; A needs a lab report; C is not listable", () => {
    expect(gradeBatch({ inspection_passed: false, gi: 90 }).grade).toBeNull();
    expect(gradeBatch({ inspection_passed: true, gi: 86 }).grade).toBe("B");
    expect(gradeBatch({ inspection_passed: true, gi: 60 })).toMatchObject({ grade: "C", listable: false });
    expect(gradeBatch({ inspection_passed: true, gi: 86, lab: { meets_fco: true, fco_version: "FCO 1985 Sched IV", lab_name: "Demo Lab" } }).grade).toBe("A");
    expect(gradeBatch({ inspection_passed: true, gi: 86 }).note).toMatch(/not lab-certified/i);
  });
  it("germination index", () => { expect(germinationIndex({ seeds: 10, germ_sample: 9, germ_control: 10, root_sample_mm: 40, root_control_mm: 50 })).toBe(72); expect(germinationIndex({ seeds: 10, germ_sample: 9, germ_control: 0, root_sample_mm: 1, root_control_mm: 1 })).toBeNull(); });
  it("price band says Indicative until verified; none for C", () => {
    const t = { verified: false, note: "x", per_kg: { A: { low: 14, high: 20 }, B: { low: 9, high: 14 } } };
    expect(priceBand("B", t)?.label).toBe("Indicative"); expect(priceBand("C", t)).toBeNull();
  });
  it("buyer match explains itself and ranks nearer, grade-matching buyers first", () => {
    const soc = { lat: 19.12, lng: 72.9 };
    const buyers = [{ id: "far", name: "Far", kind: "farm", lat: 19.7, lng: 73.4, min_kg: 5, max_kg: 90, grades: ["B"], reliability: 0.9, demo: true }, { id: "near", name: "Near", kind: "nursery", lat: 19.13, lng: 72.92, min_kg: 5, max_kg: 90, grades: ["A", "B"], reliability: 0.8, demo: true }, { id: "wrong", name: "A only", kind: "nursery", lat: 19.12, lng: 72.9, min_kg: 5, max_kg: 90, grades: ["A"], reliability: 1, demo: true }];
    const m = matchBuyers({ grade: "B", qty_kg: 20, society: soc }, buyers);
    expect(m[0]!.buyer.id).toBe("near"); expect(m.at(-1)!.buyer.id).not.toBe("near"); expect(m[0]!.reasons.length).toBeGreaterThanOrEqual(3);
  });
  it("CO2e is a labelled range", () => {
    const c = co2eAvoided(1000, { landfill_doc: 0.15, docf: 0.5, f: 0.5, compost_ch4_g_per_kg: 4, gwp_ch4: 28, verified: false, source: "IPCC 2006 (to verify)" });
    expect(c.kind).toBe("estimate"); expect(c.low).toBeLessThan(c.high); expect(c.verified).toBe(false); expect(c.mid).toBeGreaterThan(0);
  });
});
describe("honesty: every maturity estimate is a labelled range with reasons", () => {
  it("holds for batches at several ages, including one that never got hot", () => {
    for (const hot of [62, 44]) for (const days of [1, 4, 9]) {
      const samples = Array.from({ length: days * 24 }, (_, h) => ({ ts: Date.UTC(2026, 11, 1) + h * 3600_000, core: 28 + (hot - 28) * Math.exp(-h / 100), amb: 28, moist: 55 }));
      const e = estimateMaturity({ samples, phase: detectPhase(samples), now_ms: samples.at(-1)!.ts });
      expect(e.kind).toBe("estimate"); expect(e.model_version).toMatch(/^greybox/); expect(e.reasons.length).toBeGreaterThanOrEqual(3);
      expect(e.progress.low).toBeLessThanOrEqual(e.progress.mid); expect(e.progress.mid).toBeLessThanOrEqual(e.progress.high);
      if (e.days_to_ready) expect(e.days_to_ready.low).toBeLessThanOrEqual(e.days_to_ready.high);
    }
  });
});
