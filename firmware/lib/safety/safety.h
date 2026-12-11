// Safety decision table. Mirrors packages/engine/src/safety.ts exactly; both run safety-vectors.json. No Arduino includes: it builds natively for tests.
#pragma once
#include <cmath>
#include <cstring>

constexpr float CAP_WATER_PER_CYCLE_L = 1.5f;
constexpr float CAP_WATER_PER_DAY_L = 3.0f;
constexpr int MAX_STIR_SECONDS = 180;
constexpr int STALL_CUTOFF_MS = 300;
constexpr int LID_STOP_MS = 100;
constexpr float BAND_HIGH_PCT = 60.0f;
constexpr float TOO_HOT_C = 65.0f;

enum Running { RUN_NONE, RUN_STIR, RUN_SPRAY };
struct SafetyState { bool lid_open; bool estop; float tank_l; float water_today_l; float core_c; float moisture_pct; bool online; Running running; int motor_ma; int stall_ma; };
enum ReqKind { REQ_STIR, REQ_SPRAY };
struct SafetyRequest { ReqKind kind; int secs; int ml; };
struct Decision { bool allow; const char* reason; };
enum EvKind { EV_LID_OPEN, EV_ESTOP, EV_MOTOR_CURRENT, EV_POWER_ON };
struct SafetyEvent { EvKind kind; int ma; int for_ms; };
struct StopResult { bool stop; const char* reason; int within_ms; };

Decision safetyDecide(const SafetyState& s, const SafetyRequest& r);
StopResult safetyOnEvent(const SafetyState& s, const SafetyEvent& e);
