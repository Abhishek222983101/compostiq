import type { Calibration, ReadingIn } from "./contracts";

export const DEFAULT_CAL: Calibration = {
  moisture: { model: "linear", coeffs: [112.5, -0.0275] }, // % = a + b*raw : raw 3000 -> 30 %, raw 1500 -> 71 % (placeholder until calibrated)
  load: { offset: 0, scale: 0.0123 }, // grams per count, placeholder until calibrated
  temp_core_offset: 0,
  temp_amb_offset: 0,
};

/** DS18B20 sentinels: 85.0 °C is the power-on value, -127 °C means disconnected. Never a temperature. */
export const isSentinel = (t: number | null) => t === null || t === -127 || t === 85;

export type Calibrated = { t_core: number | null; t_amb: number | null; moist_pct: number | null; weight_g: number | null; flags: string[] };

export function calibrateReading(r: ReadingIn, cal: Calibration = DEFAULT_CAL): Calibrated {
  const flags: string[] = [];
  const tc = isSentinel(r.t_core) ? null : (r.t_core as number) + cal.temp_core_offset;
  const ta = isSentinel(r.t_amb) ? null : (r.t_amb as number) + cal.temp_amb_offset;
  if (r.t_core === 85 || r.t_core === -127) flags.push("core_sentinel");
  if (r.t_amb === 85 || r.t_amb === -127) flags.push("amb_sentinel");
  let m: number | null = null;
  if (r.moist_raw !== null) {
    const c = cal.moisture.coeffs;
    const raw = r.moist_raw;
    m = cal.moisture.model === "quadratic" ? (c[0] ?? 0) + (c[1] ?? 0) * raw + (c[2] ?? 0) * raw * raw : (c[0] ?? 0) + (c[1] ?? 0) * raw;
    m = Math.round(Math.min(100, Math.max(0, m)) * 10) / 10;
  }
  const w = r.weight_raw === null ? null : Math.max(0, Math.round((r.weight_raw - cal.load.offset) * cal.load.scale));
  return { t_core: ta === null && tc === null ? null : tc, t_amb: ta, moist_pct: m, weight_g: w, flags };
}
