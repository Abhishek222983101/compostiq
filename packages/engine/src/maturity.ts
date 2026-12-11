import type { Estimate } from "./contracts";
import { hourly, type PhaseResult, type Sample } from "./phase";

export const MODEL_VERSION = "greybox-v0.1";
/** Haug (Practical Handbook of Compost Engineering) temperature factor; constants 1.066 and 1.21 are flagged "to verify" (RESEARCH F-26). */
export const fT = (T: number) => Math.max(0, 1.066 ** (T - 20) - 1.21 ** (T - 60));
export function fM(m: number): number {
  if (m < 20) return 0.05;
  if (m < 45) return 0.05 + ((m - 20) / 25) * 0.95;
  if (m <= 65) return 1;
  if (m <= 80) return 1 - ((m - 65) / 15) * 0.8;
  return 0.2;
}

export type MaturityParams = { k20_per_day: number; ready_progress: number; spread: { fast: number; slow: number }; loss_max: number; source: string };
export const DEFAULT_PARAMS: MaturityParams = { k20_per_day: 0.022, ready_progress: 0.85, spread: { fast: 1.12, slow: 0.9 }, loss_max: 0.45, source: "initial constants (to verify); refit on simulated batches by ml/fit_greybox.py" };

/** Effective 20 °C-days accumulated so far. */
export function effectiveDays(samples: Sample[]): number {
  let sum = 0;
  for (const h of hourly(samples)) if (h.core !== null) sum += (fT(h.core) * fM(h.moist ?? 55)) / 24;
  return sum;
}
export const progressFrom = (eff: number, k20: number) => 1 - Math.exp(-k20 * eff);

/** Forecast core temperature if nothing changes: decay toward ambient + offset with a phase-specific time constant. */
function forecastCore(phase: PhaseResult["phase"], core: number, amb: number, hoursAhead: number): number {
  const [off, tau] = phase === "thermophilic" ? [4, 72] : phase === "cooling" ? [3, 36] : phase === "curing" ? [2, 48] : [5, 60];
  return amb + off + (core - amb - off) * Math.exp(-hoursAhead / tau);
}

function daysToReady(eff0: number, k20: number, p: PhaseResult, core: number, amb: number, target: number): number | null {
  let eff = eff0;
  for (let h = 1; h <= 24 * 90; h++) {
    eff += fT(forecastCore(p.phase, core, amb, h)) / 24;
    if (progressFrom(eff, k20) >= target) return h / 24;
  }
  return null;
}

export function estimateMaturity(opts: {
  samples: Sample[]; phase: PhaseResult; now_ms: number; start_mass_g?: number | null; mass_now_g?: number | null; moisture_in_band_pct?: number | null;
  params?: MaturityParams;
}): Estimate {
  const P = opts.params ?? DEFAULT_PARAMS;
  const { phase: ph } = opts;
  const hrs = hourly(opts.samples);
  const last = [...hrs].reverse().find((h) => h.core !== null && h.amb !== null);
  const eff = effectiveDays(opts.samples);
  const reasons: string[] = [];
  const ageDays = ph.age_h / 24;

  let k20 = P.k20_per_day;
  let nudged = false;
  if (opts.start_mass_g && opts.mass_now_g && ageDays >= 3) {
    const lossObs = 1 - opts.mass_now_g / opts.start_mass_g;
    const lossPred = P.loss_max * progressFrom(eff, k20);
    if (lossPred > 0.05) {
      const ratio = Math.min(1.4, Math.max(0.7, lossObs / lossPred));
      k20 *= Math.sqrt(ratio);
      nudged = true;
      reasons.push(`Mass is down ${(lossObs * 100).toFixed(0)} % since the start; the model expected ${(lossPred * 100).toFixed(0)} %, so its speed was adjusted by ×${Math.sqrt(ratio).toFixed(2)}.`);
    }
  }
  if (!nudged) reasons.push("No mass-loss correction yet: the batch is younger than 3 days or its mass isn't known.");

  const long = ph.longest_ge55_h;
  reasons.unshift(long >= 72
    ? `Core stayed at 55 °C or above for ${(long / 24).toFixed(1)} days in one run: the 3-day pathogen window was met.`
    : long > 0
      ? `Core reached 55 °C or above for only ${long} h in one run; the 3-day pathogen window was NOT met, so don't call this batch pathogen-free.`
      : "The core never reached 55 °C, so the pathogen window was not met. Cooler batches still compost, more slowly.");
  if (ph.dt_now !== null) reasons.push(`Heat is ${ph.dt_now.toFixed(1)} °C above ambient and ${ph.trend ?? "unknown"}; phase detector says ${ph.phase}.`);
  if (opts.moisture_in_band_pct != null) reasons.push(`Moisture sat in the 50 to 60 % band ${opts.moisture_in_band_pct.toFixed(0)} % of the time; outside it the model slows the decay.`);

  const mid = progressFrom(eff, k20);
  const fast = progressFrom(eff, k20 * P.spread.fast), slow = progressFrom(eff, k20 * P.spread.slow);
  const young = ageDays < 3 ? 1.5 : 1;
  let days: Estimate["days_to_ready"] = null;
  if (last) {
    const dMid = daysToReady(eff, k20, ph, last.core!, last.amb!, P.ready_progress);
    const dLow = daysToReady(eff, k20 * P.spread.fast, ph, last.core!, last.amb!, P.ready_progress);
    const dHigh = daysToReady(eff, k20 * P.spread.slow, ph, last.core!, last.amb!, P.ready_progress);
    if (dMid !== null && dLow !== null && dHigh !== null) days = { low: Math.max(0, Math.floor(dLow / young)), mid: Math.round(dMid), high: Math.ceil(dHigh * young) };
    if (days && mid >= P.ready_progress) days = { low: 0, mid: 0, high: Math.ceil(2 * young) };
  }
  reasons.push(`Model ${MODEL_VERSION}: its constants are a first version flagged "to verify", so read the window as a range, not a promise.`);
  const suggestion: Estimate["suggestion"] = mid >= P.ready_progress && ph.phase === "curing" ? "inspect_now" : ph.phase === "curing" ? "keep_curing" : "keep_going";
  return {
    kind: "estimate", what: "maturity", model_version: MODEL_VERSION,
    progress: { low: Math.round(slow * 1000) / 1000, mid: Math.round(mid * 1000) / 1000, high: Math.round(fast * 1000) / 1000 },
    days_to_ready: days, phase: ph.phase, suggestion, reasons, as_of: new Date(opts.now_ms).toISOString(),
  };
}

export const describeDays = (d: Estimate["days_to_ready"]) => (!d ? "unknown" : d.high === 0 ? "now" : d.low === d.high ? `${d.low} days` : `${d.low} to ${d.high} days`);
