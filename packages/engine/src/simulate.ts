import { DEFAULT_CAL } from "./calibrate";
import { fM, fT } from "./maturity";

/** Grey-box batch simulator used by seeding, the live simulated units and the tests. Deterministic for a given seed. */
export function mulberry32(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash2 = (a: number, b: number) => mulberry32((a * 2654435761) ^ (b * 40503))();

export type SimParams = {
  seed: number; start_ms: number; ambient_mean: number; ambient_amp: number; start_mass_kg: number; start_moisture: number;
  q0: number; ks: number; tau_h: number; stall?: boolean; stall_fix_h?: number; // stall: starts without enough nitrogen, no heat until greens are added at stall_fix_h
};
export type SimState = { ms: number; S: number; T: number; water_kg: number; dry_kg: number; O2: number; last_stir_ms: number | null; water_added_today_l: number };

export const defaultParams = (seed: number, start_ms: number, over: Partial<SimParams> = {}): SimParams => ({
  seed, start_ms, ambient_mean: 28, ambient_amp: 3, start_mass_kg: 8, start_moisture: 0.56, q0: 0.46, ks: 0.0003, tau_h: 16, ...over,
});

export function ambientAt(p: SimParams, ms: number): number {
  const hour = ((ms / 3600_000) % 24 + 24) % 24; // UTC hour; IST = +5.5, afternoon peak ~ 14:00 IST = 08:30 UTC
  return p.ambient_mean + p.ambient_amp * Math.sin(((hour - 2.5) / 24) * 2 * Math.PI);
}

export function initSim(p: SimParams): SimState {
  const water = p.start_mass_kg * p.start_moisture;
  return { ms: p.start_ms, S: p.stall ? 0.15 : 1, T: ambientAt(p, p.start_ms) + 1, water_kg: water, dry_kg: p.start_mass_kg - water, O2: 1, last_stir_ms: null, water_added_today_l: 0 };
}

export type SimAction = { water_l?: number; dry_kg?: number; stir?: boolean; greens_kg?: number };
const massOf = (s: SimState) => s.dry_kg + s.water_kg;
export const moistureOf = (s: SimState) => (s.water_kg / massOf(s)) * 100;

/** Advance by stepMin minutes (use <= 15). Heat balance: dT = Q - (T - Tamb)/tau; Q ~ substrate x temperature factor x moisture factor x oxygen. */
export function stepSim(p: SimParams, s: SimState, stepMin: number, act: SimAction = {}): SimState {
  const dtH = stepMin / 60;
  const n = { ...s, ms: s.ms + stepMin * 60_000 };
  const amb = ambientAt(p, n.ms);
  if (act.water_l) { n.water_kg += act.water_l; n.water_added_today_l += act.water_l; }
  if (act.dry_kg) { n.dry_kg += act.dry_kg * 0.9; n.water_kg += act.dry_kg * 0.1; }
  if (act.greens_kg) { n.S = Math.min(1, n.S + act.greens_kg * 0.15); n.dry_kg += act.greens_kg * 0.2; n.water_kg += act.greens_kg * 0.8; }
  if (act.stir) { n.O2 = 1; n.last_stir_ms = n.ms; n.T -= Math.max(0, (s.T - amb) * 0.04); }
  const m = moistureOf(n);
  const f = fT(s.T) * fM(m);
  const oxy = 0.55 + 0.45 * s.O2;
  const inh = s.T <= 58 ? 1 : Math.max(0, (70 - s.T) / 12); // thermophiles are inhibited above ~65 °C
  const Q = p.q0 * s.S * f * oxy * inh;
  const sub = Math.min(s.S, p.ks * f * s.S * dtH);
  n.S = Math.max(0, n.S - sub);
  n.T = s.T + (Q - (s.T - amb) / p.tau_h) * dtH;
  n.O2 = Math.max(0, s.O2 - 0.012 * dtH * (0.4 + Math.min(1, f / 8)));
  n.dry_kg = Math.max(0.1, n.dry_kg - sub * 0.5 * (p.start_mass_kg * (1 - p.start_moisture)) );
  const evap = Math.max(0, (n.T - amb) / 30) * 0.012 * dtH * (p.start_mass_kg / 8); // kg of water per hour at 30 °C above ambient
  n.water_kg = Math.max(0.1, n.water_kg - evap);
  if (n.ms - (s.ms - (s.ms % 86400000)) >= 86400000) n.water_added_today_l = new Date(n.ms).getUTCDate() === new Date(s.ms).getUTCDate() ? n.water_added_today_l : 0;
  return n;
}

export type SimReading = { t_core: number | null; t_amb: number | null; moist_raw: number; weight_raw: number; lid: "closed"; truth: { T: number; moisture: number; mass_kg: number } };
export type Faults = { probe_disconnect?: boolean; moisture_stuck?: number; weight_glitch?: number };

/** What the unit would report: truth + sensor noise, then inverse of the default calibration, then faults. */
export function senseSim(p: SimParams, s: SimState, faults: Faults = {}): SimReading {
  const k = Math.floor(s.ms / 60_000);
  const n = (i: number, sd: number) => (hash2(p.seed + i, k) - 0.5) * 2 * sd;
  const m = moistureOf(s) + n(1, 0.35);
  const lin = DEFAULT_CAL.moisture.coeffs;
  const raw = Math.round((faults.moisture_stuck ?? m - (lin[0] ?? 0)) / (faults.moisture_stuck !== undefined ? 1 : (lin[1] ?? -1)));
  const moistRaw = faults.moisture_stuck !== undefined ? Math.round((faults.moisture_stuck - (lin[0] ?? 0)) / (lin[1] ?? -1)) : raw;
  const mass = massOf(s) + n(3, 0.01);
  const wraw = Math.round((mass * 1000) / DEFAULT_CAL.load.scale) + (faults.weight_glitch ?? 0);
  return {
    t_core: faults.probe_disconnect ? -127 : Math.round((s.T + n(2, 0.15)) * 100) / 100,
    t_amb: Math.round((ambientAt(p, s.ms) + n(4, 0.15)) * 100) / 100,
    moist_raw: Math.min(4095, Math.max(0, moistRaw)),
    weight_raw: wraw,
    lid: "closed",
    truth: { T: s.T, moisture: moistureOf(s), mass_kg: mass },
  };
}

/** Run a batch forward in 10-minute steps with an operator who stirs on schedule and corrects moisture when it leaves the band. Returns hourly truths. */
export function runBatch(p: SimParams, hours: number, opts: { operator?: boolean } = { operator: true }) {
  let s = initSim(p);
  const out: { s: SimState; actions: { water_l?: number; dry_kg?: number; stir?: boolean; at: number }[] }[] = [];
  const stepsPerH = 6;
  for (let h = 0; h < hours; h++) {
    const acts: { water_l?: number; dry_kg?: number; stir?: boolean; at: number }[] = [];
    for (let i = 0; i < stepsPerH; i++) {
      let a: SimAction = {};
      if (opts.operator && i === 0) {
        const every = s.T >= 45 ? 12 : 24;
        if (h % every === every - 1) { a = { ...a, stir: true }; acts.push({ stir: true, at: s.ms }); }
        const m = moistureOf(s);
        if (h % 6 === 5 && m < 49.5 && s.T < 65) { const w = Math.min(1.5, (massOf(s) * (0.55 - m / 100)) / 0.45); a = { ...a, water_l: w }; acts.push({ water_l: Math.round(w * 100) / 100, at: s.ms }); }
        if (h % 6 === 5 && m > 62) { const d = Math.min(1.5, (massOf(s) * (m / 100 - 0.55)) / 0.45); a = { ...a, dry_kg: d, stir: true }; acts.push({ dry_kg: Math.round(d * 100) / 100, at: s.ms }); }
        if (p.stall && p.stall_fix_h === h) { a = { ...a, greens_kg: 1.5, stir: true }; acts.push({ stir: true, at: s.ms }); }
      }
      s = stepSim(p, s, 10, a);
    }
    out.push({ s, actions: acts });
  }
  return out;
}

export type FineStep = { s: SimState; acts: { water_l?: number; dry_kg?: number; stir?: boolean; greens_kg?: number; at: number }[] };
/** Same operator policy as runBatch, but returns every 10-minute step (what a unit would report). */
export function runBatchFine(p: SimParams, hours: number, opts: { operator?: boolean; faults?: (stepIndex: number) => Faults } = { operator: true }) {
  let s = initSim(p);
  const out: FineStep[] = [];
  for (let h = 0; h < hours; h++) {
    for (let i = 0; i < 6; i++) {
      let a: SimAction = {};
      const acts: FineStep["acts"] = [];
      if (opts.operator !== false && i === 0) {
        const every = s.T >= 45 ? 12 : 24;
        if (h % every === every - 1) { a = { ...a, stir: true }; acts.push({ stir: true, at: s.ms }); }
        const m = moistureOf(s);
        if (h % 6 === 5 && m < 49.5 && s.T < 65) { const w = Math.min(1.5, (massOf(s) * (0.55 - m / 100)) / 0.45); a = { ...a, water_l: w }; acts.push({ water_l: Math.round(w * 100) / 100, at: s.ms }); }
        if (h % 6 === 5 && m > 62) { const d = Math.min(1.5, (massOf(s) * (m / 100 - 0.55)) / 0.45); a = { ...a, dry_kg: d, stir: true }; acts.push({ dry_kg: Math.round(d * 100) / 100, at: s.ms }); }
        if (p.stall && p.stall_fix_h === h) { a = { ...a, greens_kg: 1.5, stir: true }; acts.push({ greens_kg: 1.5, stir: true, at: s.ms }); }
      }
      s = stepSim(p, s, 10, a);
      out.push({ s, acts });
    }
  }
  return out;
}
