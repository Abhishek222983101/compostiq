// Exports simulated batches (the same simulator the app uses) as JSON for the Python fit. Truth label = fraction of substrate consumed.
import { writeFileSync } from "node:fs";
import { defaultParams, runBatchFine } from "@ciq/engine";
const T0 = Date.UTC(2026, 0, 1);
const out: unknown[] = [];
for (let i = 0; i < 40; i++) {
  const r = (n: number) => { let a = (i + 1) * 9301 + n * 49297; a = (a * 233280) % 2147483647; return (a % 10000) / 10000; };
  const p = defaultParams(100 + i, T0, { q0: 0.40 + r(1) * 0.12, tau_h: 12 + r(2) * 8, ks: 0.0002 + r(3) * 0.0006, start_moisture: 0.48 + r(4) * 0.12, ambient_mean: 24 + r(5) * 8 });
  const steps = runBatchFine(p, 24 * 30);
  const hourly = steps.filter((_, k) => k % 6 === 5).map((s) => ({ ts: s.s.ms, core: +s.s.T.toFixed(2), amb: +(p.ambient_mean).toFixed(1), moist: +((s.s.water_kg / (s.s.water_kg + s.s.dry_kg)) * 100).toFixed(1), truth: +(1 - s.s.S).toFixed(4), mass_kg: +(s.s.dry_kg + s.s.water_kg).toFixed(3) }));
  out.push({ id: `sim-${i}`, start_mass_kg: p.start_mass_kg, hourly });
}
writeFileSync(new URL("./data/sim_batches.json", import.meta.url), JSON.stringify(out));
console.log(`exported ${out.length} simulated batches`);
