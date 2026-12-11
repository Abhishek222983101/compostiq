import type { PhaseKey } from "./phase";

/** Hours between stirs by phase. Extra stir when the core is too hot (> 65 °C) to bring in air and cool it. */
export const STIR_INTERVAL_H: Record<PhaseKey, number> = { mesophilic: 24, thermophilic: 12, cooling: 24, curing: 72 };
export const MAX_STIR_SECONDS = 180;

export function stirDue(opts: { phase: PhaseKey; last_stir_ms: number | null; now_ms: number; core_c: number | null; opened_ms: number }) {
  const every = STIR_INTERVAL_H[opts.phase] * 3600_000;
  const ref = opts.last_stir_ms ?? opts.opened_ms;
  const since_h = (opts.now_ms - ref) / 3600_000;
  if (opts.core_c !== null && opts.core_c >= 65) return { due: true, urgent: true, since_h, reason: `Core is ${opts.core_c.toFixed(0)} °C, above 65 °C. Stir now to bring in air.` };
  const due = opts.now_ms - ref >= every;
  return { due, urgent: false, since_h, reason: due ? `${since_h.toFixed(0)} h since the last stir; ${opts.phase} phase wants one every ${STIR_INTERVAL_H[opts.phase]} h.` : `Next stir in ${Math.max(0, STIR_INTERVAL_H[opts.phase] - since_h).toFixed(0)} h.` };
}
