/**
 * Safety decision table. This is the SINGLE SOURCE for interlock behaviour: the TypeScript simulator, the /drill page and the C++ firmware
 * (firmware/lib/safety) all run the same vectors in `safety-vectors.json`. The server can only ask; this decides.
 */
import { CAPS, BAND } from "./moisture";
import { MAX_STIR_SECONDS } from "./stir";

export type SafetyState = {
  lid: "closed" | "open"; estop: boolean; tank_l: number; water_today_l: number; core_c: number | null; moisture_pct: number | null;
  online: boolean; running: "stir" | "spray" | null; motor_ma: number; stall_ma: number; stall_ms: number;
};
export type SafetyRequest = { kind: "stir" | "spray"; secs?: number; ml?: number };
export type Decision = { allow: true } | { allow: false; reason: string };

export const STALL_CUTOFF_MS = 300;
export const LID_STOP_MS = 100;

export function decide(s: SafetyState, r: SafetyRequest): Decision {
  if (s.estop) return { allow: false, reason: "estop" };
  if (s.lid === "open") return { allow: false, reason: "lid_open" };
  if (s.running) return { allow: false, reason: "busy" };
  if (r.kind === "stir") {
    const secs = r.secs ?? 0;
    if (!(secs > 0)) return { allow: false, reason: "bad_amount" };
    if (secs > MAX_STIR_SECONDS) return { allow: false, reason: "over_max_runtime" };
    return { allow: true };
  }
  const l = (r.ml ?? 0) / 1000;
  if (!(l > 0)) return { allow: false, reason: "bad_amount" };
  if (!s.online) return { allow: false, reason: "offline_no_spray" };
  if (l > CAPS.water_per_cycle_l + 1e-9) return { allow: false, reason: "over_cycle_cap" };
  if (s.water_today_l + l > CAPS.water_per_day_l + 1e-9) return { allow: false, reason: "over_daily_cap" };
  if (s.tank_l < l) return { allow: false, reason: "tank_empty" };
  if (s.core_c !== null && s.core_c >= 65) return { allow: false, reason: "too_hot_no_spray" };
  if (s.moisture_pct !== null && s.moisture_pct > BAND.high) return { allow: false, reason: "too_wet_no_spray" };
  return { allow: true };
}

export type SafetyEvent = { kind: "lid_open" } | { kind: "estop" } | { kind: "motor_current"; ma: number; for_ms: number } | { kind: "power_on" };
export type StopResult = { stop: boolean; reason: string | null; within_ms: number | null };

/** What happens to a RUNNING actuator when something changes. Outputs are always off after power_on. */
export function onEvent(s: SafetyState, e: SafetyEvent): StopResult {
  if (e.kind === "power_on") return { stop: true, reason: "boot_outputs_off", within_ms: 0 };
  if (!s.running) return { stop: false, reason: null, within_ms: null };
  if (e.kind === "lid_open") return { stop: true, reason: "lid_open_stop", within_ms: LID_STOP_MS };
  if (e.kind === "estop") return { stop: true, reason: "estop_stop", within_ms: 0 };
  if (e.kind === "motor_current" && s.running === "stir" && e.ma > s.stall_ma && e.for_ms >= STALL_CUTOFF_MS) return { stop: true, reason: "stall", within_ms: STALL_CUTOFF_MS };
  return { stop: false, reason: null, within_ms: null };
}
