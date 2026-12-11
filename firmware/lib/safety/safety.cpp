#include "safety.h"

Decision safetyDecide(const SafetyState& s, const SafetyRequest& r) {
  if (s.estop) return {false, "estop"};
  if (s.lid_open) return {false, "lid_open"};
  if (s.running != RUN_NONE) return {false, "busy"};
  if (r.kind == REQ_STIR) {
    if (!(r.secs > 0)) return {false, "bad_amount"};
    if (r.secs > MAX_STIR_SECONDS) return {false, "over_max_runtime"};
    return {true, ""};
  }
  const float l = r.ml / 1000.0f;
  if (!(l > 0)) return {false, "bad_amount"};
  if (!s.online) return {false, "offline_no_spray"};
  if (l > CAP_WATER_PER_CYCLE_L + 1e-6f) return {false, "over_cycle_cap"};
  if (s.water_today_l + l > CAP_WATER_PER_DAY_L + 1e-6f) return {false, "over_daily_cap"};
  if (s.tank_l < l) return {false, "tank_empty"};
  if (!std::isnan(s.core_c) && s.core_c >= TOO_HOT_C) return {false, "too_hot_no_spray"};
  if (!std::isnan(s.moisture_pct) && s.moisture_pct > BAND_HIGH_PCT) return {false, "too_wet_no_spray"};
  return {true, ""};
}

StopResult safetyOnEvent(const SafetyState& s, const SafetyEvent& e) {
  if (e.kind == EV_POWER_ON) return {true, "boot_outputs_off", 0};
  if (s.running == RUN_NONE) return {false, "", -1};
  if (e.kind == EV_LID_OPEN) return {true, "lid_open_stop", LID_STOP_MS};
  if (e.kind == EV_ESTOP) return {true, "estop_stop", 0};
  if (e.kind == EV_MOTOR_CURRENT && s.running == RUN_STIR && e.ma > s.stall_ma && e.for_ms >= STALL_CUTOFF_MS) return {true, "stall", STALL_CUTOFF_MS};
  return {false, "", -1};
}
