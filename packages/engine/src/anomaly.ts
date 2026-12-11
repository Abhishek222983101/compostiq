import type { Anomaly } from "./contracts";
import type { PhaseKey } from "./phase";

export type R = { ts: number; core: number | null; amb: number | null; moist: number | null; weight_g: number | null; flags?: string[]; lid?: string };

const med = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2]! : (s[n / 2 - 1]! + s[n / 2]!) / 2) : 0; };
const mad = (xs: number[], m: number) => med(xs.map((x) => Math.abs(x - m)));

export type AnomalyInput = {
  now_ms: number; kind: "real" | "simulated" | "replay"; interval_s: number; last_seen_ms: number | null;
  recent: R[]; // ascending by ts, up to the last 48 h
  phase: PhaseKey; age_h: number; intake_recent: boolean; // intake event in the last 10 minutes
  moisture_band: { low: number; high: number };
};

/** Every rule returns a suggested action. Thresholds are written down in SYSTEM-ARCHITECTURE §3.5. */
export function detectAnomalies(i: AnomalyInput): Anomaly[] {
  const out: Anomaly[] = [];
  const last = i.recent[i.recent.length - 1];
  const sinceS = i.last_seen_ms ? (i.now_ms - i.last_seen_ms) / 1000 : Infinity;

  const offlineS = Math.max(900, 6 * i.interval_s);
  if (sinceS > offlineS) out.push({ code: "OFFLINE", severity: "risk", detail: { since_min: Math.round(sinceS / 60) }, suggested: "Check power and Wi-Fi at the unit. The unit keeps stirring on schedule but never sprays while offline." });
  else if (sinceS > 3 * i.interval_s) out.push({ code: "STALE", severity: "warn", detail: { since_s: Math.round(sinceS) }, suggested: "Readings are late. Wait one more interval, then check the unit's Wi-Fi." });
  if (!last) return out;

  if (last.flags?.some((f) => f.endsWith("sentinel"))) out.push({ code: "TEMP_SENTINEL", severity: "risk", detail: { flags: last.flags }, suggested: "A probe reads 85 °C (power-on value) or −127 °C (disconnected). Check the probe wiring. These readings are not used." });
  if (last.lid === "open") out.push({ code: "LID_OPEN", severity: "info", detail: {}, suggested: "Lid is open. Stirring is blocked until it is closed." });

  const lastHour = i.recent.filter((r) => r.ts >= i.now_ms - 3600_000);
  const hot = i.recent.filter((r) => r.ts >= i.now_ms - 30 * 60_000 && r.core !== null);
  if (last.core !== null && (last.core >= 70 || (hot.length >= 3 && hot.every((r) => (r.core as number) >= 65)))) {
    out.push({ code: "TOO_HOT", severity: "risk", detail: { core_c: last.core }, suggested: "Core is above 65 °C. Stir now to cool it, add dry leaves for airflow, and do not spray. Above 70 °C there is a fire risk." });
  }
  if (last.moist !== null) {
    if (last.moist > 65) out.push({ code: "TOO_WET", severity: "warn", detail: { moisture_pct: last.moist }, suggested: "Too wet (smell and anaerobic pockets). Add dry leaves and stir. Never spray." });
    else if (last.moist < i.moisture_band.low && i.age_h >= 2) out.push({ code: "TOO_DRY", severity: "warn", detail: { moisture_pct: last.moist }, suggested: "Too dry, microbes slow down. See the water recommendation on the batch page." });
  }

  const win = i.recent.filter((r) => r.ts >= i.now_ms - 3 * 3600_000);
  const cores = win.map((r) => r.core).filter((x): x is number => x !== null);
  if (cores.length >= 12 && Math.max(...cores) - Math.min(...cores) < 0.01 && i.kind !== "replay") out.push({ code: "FLATLINE", severity: "warn", detail: { hours: 3, value: cores[0] }, suggested: "Core temperature has not moved at all for 3 hours. The probe may be stuck or unplugged." });
  const moists = win.map((r) => r.moist).filter((x): x is number => x !== null);
  if (moists.length >= 12 && Math.max(...moists) - Math.min(...moists) < 0.001) out.push({ code: "FLATLINE", severity: "warn", detail: { sensor: "moisture", hours: 3 }, suggested: "Moisture reading is perfectly flat. Check the sensor is inserted and its cable is intact." });

  if (i.phase !== "curing" && i.age_h >= 48 && i.age_h <= 24 * 10) {
    const day = i.recent.filter((r) => r.ts >= i.now_ms - 24 * 3600_000 && r.core !== null && r.amb !== null);
    if (day.length >= 6 && day.every((r) => (r.core as number) - (r.amb as number) < 2) && last.moist !== null && last.moist >= i.moisture_band.low && last.moist <= i.moisture_band.high && (i.phase === "mesophilic")) {
      out.push({ code: "STALLED", severity: "warn", detail: { hours: 24 }, suggested: "No heat for 24 hours with moisture in band. Add nitrogen-rich greens (kitchen scraps) and stir, then check again tomorrow." });
    }
  }

  const w = i.recent.filter((r) => r.weight_g !== null);
  if (w.length >= 2 && !i.intake_recent) {
    const a = w[w.length - 2]!, b = w[w.length - 1]!;
    if (b.ts - a.ts <= 10 * 60_000 && Math.abs((b.weight_g as number) - (a.weight_g as number)) > 500) out.push({ code: "WEIGHT_JUMP", severity: "warn", detail: { delta_g: (b.weight_g as number) - (a.weight_g as number) }, suggested: "Weight changed by more than 0.5 kg with no intake logged. Check the load cells, or log the intake." });
  }

  const base = i.recent.filter((r) => r.core !== null && r.ts < i.now_ms - 3600_000 && r.ts >= i.now_ms - 24 * 3600_000).map((r) => r.core as number);
  if (base.length >= 24 && last.core !== null && lastHour.length) {
    const m = med(base), s = Math.max(0.5, 1.4826 * mad(base, m));
    const z = (last.core - m) / s;
    if (Math.abs(z) > 4 && Math.abs(last.core - m) > 6) out.push({ code: "ROBUST_Z", severity: "info", detail: { z: Math.round(z * 10) / 10, median_c: Math.round(m * 10) / 10 }, suggested: "Core is far from its own last-24-hour pattern. Check for an open lid, a fresh intake or a probe that has moved." });
  }
  return out;
}
