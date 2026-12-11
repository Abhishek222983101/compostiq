export type PhaseKey = "mesophilic" | "thermophilic" | "cooling" | "curing";
export type Sample = { ts: number; core: number | null; amb: number | null; moist?: number | null };
export type Hour = { h: number; core: number | null; amb: number | null; moist: number | null };

const med = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const n = s.length; return n === 0 ? null : n % 2 ? s[(n - 1) / 2]! : (s[n / 2 - 1]! + s[n / 2]!) / 2; };

/** Resample to hourly medians. Gaps stay as nulls so a dead probe cannot fake a phase. */
export function hourly(samples: Sample[]): Hour[] {
  if (samples.length === 0) return [];
  const buckets = new Map<number, { c: number[]; a: number[]; m: number[] }>();
  for (const s of samples) {
    const h = Math.floor(s.ts / 3600_000);
    const b = buckets.get(h) ?? { c: [], a: [], m: [] };
    if (s.core !== null) b.c.push(s.core);
    if (s.amb !== null) b.a.push(s.amb);
    if (s.moist != null) b.m.push(s.moist);
    buckets.set(h, b);
  }
  const hs = [...buckets.keys()].sort((a, b) => a - b);
  const out: Hour[] = [];
  for (let h = hs[0]!; h <= hs[hs.length - 1]!; h++) {
    const b = buckets.get(h);
    out.push({ h, core: b ? med(b.c) : null, amb: b ? med(b.a) : null, moist: b ? med(b.m) : null });
  }
  return out;
}

export const AGREE_H = 3; // a phase change needs 3 hours of agreement
export const HOT_C = 45;
export const PATHOGEN_C = 55;

export type PhaseResult = {
  phase: PhaseKey;
  since_ms: number | null;
  peak_core: number | null;
  peak_dt: number | null;
  longest_ge55_h: number;
  hours_ge45: number;
  dt_now: number | null;
  trend: "rising" | "falling" | "steady" | null;
  age_h: number;
};

export function detectPhase(samples: Sample[]): PhaseResult {
  const hrs = hourly(samples);
  let phase: PhaseKey = "mesophilic";
  let since: number | null = hrs[0] ? hrs[0].h * 3600_000 : null;
  let peakCore: number | null = null, peakDt: number | null = null;
  let run55 = 0, longest55 = 0, ge45 = 0;
  let hot = 0, cold = 0, flat = 0, dropA = 0;
  for (let i = 0; i < hrs.length; i++) {
    const x = hrs[i]!;
    const c = x.core, dt = c !== null && x.amb !== null ? c - x.amb : null;
    if (c !== null) { peakCore = peakCore === null ? c : Math.max(peakCore, c); if (c >= HOT_C) ge45++; }
    if (dt !== null) peakDt = peakDt === null ? dt : Math.max(peakDt, dt);
    if (c !== null && c >= PATHOGEN_C) { run55++; longest55 = Math.max(longest55, run55); } else if (c !== null) run55 = 0;
    hot = c !== null && c >= HOT_C ? hot + 1 : 0;
    cold = c !== null && c < HOT_C ? cold + 1 : c === null ? cold : 0;
    flat = dt !== null && dt < 2.5 ? flat + 1 : dt === null ? flat : 0;
    dropA = dt !== null && peakDt !== null && peakDt >= 6 && dt < 4 ? dropA + 1 : dt === null ? dropA : 0;
    const at = (n: number) => (hrs[i - n + 1]?.h ?? x.h) * 3600_000;
    if (phase === "mesophilic") {
      if (hot >= AGREE_H) { phase = "thermophilic"; since = at(AGREE_H); }
      else if (i >= 48 && dropA >= AGREE_H) { phase = "cooling"; since = at(AGREE_H); }
    } else if (phase === "thermophilic") {
      if (cold >= AGREE_H) { phase = "cooling"; since = at(AGREE_H); flat = 0; }
    } else if (phase === "cooling") {
      if (flat >= AGREE_H) { phase = "curing"; since = at(AGREE_H); }
    }
  }
  const last = hrs[hrs.length - 1];
  const dtNow = last && last.core !== null && last.amb !== null ? last.core - last.amb : null;
  const back = hrs[hrs.length - 7];
  const dtBack = back && back.core !== null && back.amb !== null ? back.core - back.amb : null;
  const trend = dtNow === null || dtBack === null ? null : dtNow - dtBack > 1.5 ? "rising" : dtNow - dtBack < -1.5 ? "falling" : "steady";
  return { phase, since_ms: since, peak_core: peakCore, peak_dt: peakDt, longest_ge55_h: longest55, hours_ge45: ge45, dt_now: dtNow, trend, age_h: hrs.length };
}
