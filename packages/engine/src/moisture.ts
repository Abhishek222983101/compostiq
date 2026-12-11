import type { Recommendation } from "./contracts";

/** Moisture band for composting (US EPA Decision-Maker's Guide ch. 7: 50 to 60 %). Target = middle of the band. */
export const BAND = { low: 50, high: 60, target: 55 } as const;
export const CAPS = { water_per_cycle_l: 1.5, water_per_day_l: 3.0, dry_per_cycle_kg: 1.5 } as const;
export const DRY_MATTER_MOISTURE = 10; // % moisture of dry leaves / shredded paper added as browns [assumed, calibrate]

/**
 * Water to add so the mixture reaches target t (fractions):  (M*m + W) / (M + W) = t  ->  W = M*(t - m)/(1 - t)
 * Dry matter D of moisture d:                                (M*m + D*d) / (M + D) = t  ->  D = M*(m - t)/(t - d)
 * M = wet mass in kg. 1 L of water = 1 kg.
 */
export function recommend(opts: { wet_mass_kg: number; moisture_pct: number; water_used_today_l?: number; lid_open?: boolean; tank_empty?: boolean; core_c?: number | null }): Recommendation {
  const M = opts.wet_mass_kg;
  const m = opts.moisture_pct / 100;
  const t = BAND.target / 100;
  const d = DRY_MATTER_MOISTURE / 100;
  const none = (reason: string): Recommendation => ({ kind: "none", amount: 0, unit: "L", capped: false, reason, formula: { name: "In band", text: "No change needed", inputs: { moisture_pct: opts.moisture_pct }, result: 0 }, wait_minutes: 0, expected_moisture: opts.moisture_pct });

  if (opts.moisture_pct >= BAND.low && opts.moisture_pct <= BAND.high) return none(`Moisture ${opts.moisture_pct.toFixed(1)} % is inside the ${BAND.low} to ${BAND.high} % band.`);

  if (m < t) {
    if ((opts.core_c ?? 0) >= 65) return none("Core is above 65 °C. Stir to cool first; do not add water to a batch this hot.");
    const W = (M * (t - m)) / (1 - t);
    const left = Math.max(0, CAPS.water_per_day_l - (opts.water_used_today_l ?? 0));
    const cap = Math.min(CAPS.water_per_cycle_l, left);
    const amount = Math.min(W, cap);
    const capped = W > cap + 1e-9;
    const after = ((M * m + amount) / (M + amount)) * 100;
    return {
      kind: "water",
      amount: Math.round(amount * 100) / 100,
      unit: "L",
      capped,
      reason: capped ? `Needs ${W.toFixed(2)} L to reach ${BAND.target} %, limited to ${amount.toFixed(2)} L by the spray caps. Re-check, then repeat.` : `Too dry at ${opts.moisture_pct.toFixed(1)} %. Add water to reach ${BAND.target} %.`,
      formula: { name: "Water to add", text: "W = M × (t − m) / (1 − t)", inputs: { M_kg: M, m_pct: opts.moisture_pct, t_pct: BAND.target }, result: Math.round(W * 100) / 100 },
      wait_minutes: 10,
      expected_moisture: Math.round(after * 10) / 10,
    };
  }
  const D = (M * (m - t)) / (t - d);
  const amount = Math.min(D, CAPS.dry_per_cycle_kg);
  const capped = D > CAPS.dry_per_cycle_kg + 1e-9;
  const after = ((M * m + amount * d) / (M + amount)) * 100;
  return {
    kind: "dry",
    amount: Math.round(amount * 100) / 100,
    unit: "kg",
    capped,
    reason: capped ? `Needs ${D.toFixed(2)} kg of dry leaves to reach ${BAND.target} %, adding at most ${amount.toFixed(2)} kg per round.` : `Too wet at ${opts.moisture_pct.toFixed(1)} %. Add dry leaves (about ${DRY_MATTER_MOISTURE} % moisture) and stir.`,
    formula: { name: "Dry matter to add", text: "D = M × (m − t) / (t − d)", inputs: { M_kg: M, m_pct: opts.moisture_pct, t_pct: BAND.target, d_pct: DRY_MATTER_MOISTURE }, result: Math.round(D * 100) / 100 },
    wait_minutes: 10,
    expected_moisture: Math.round(after * 10) / 10,
  };
}

/** Pump run time from a calibrated flow. Hard-capped at the per-cycle limit regardless of caller. */
export function pumpSeconds(litres: number, ml_per_s: number): number {
  const l = Math.min(Math.max(0, litres), CAPS.water_per_cycle_l);
  return Math.round(((l * 1000) / ml_per_s) * 10) / 10;
}
