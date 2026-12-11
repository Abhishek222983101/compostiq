---
doc: prototype-architecture (hackathon build, plan of record)
status: planned
last_updated: 2026-12-11
---

# CompostIQ hackathon prototype: architecture
**What this is:** the build we actually ship for QUASAR 5.0. The prototype puts a **working slice of every layer** of the vision in front of the judges. Each part of the vision is either **built**, **simulated (labelled)**, or **shown as future scope** on our own roadmap page. The judges see the whole product, and nothing is faked.

| Doc | Role |
|---|---|
| `VISION-ARCHITECTURE.md` | The full product: deck, slides 2–5, "future scope" |
| **This file** | What we build for the hackathon, and how |
| `PROTOTYPE-UI-MAP.md` | Every page and section, mapped from the Bunker UI we reuse |
| `04-DELIVERY/PROTOTYPE-BUILD-PLAN.md` | Phases Q0–Q13, the checklist |
| `SYSTEM-ARCHITECTURE.md` + `BUILD-PLAN.md` | The fuller build (MQTT-free but heavier: Neon Auth, RLS, full marketplace). Use it as a reference when the judges ask for more depth, or after the event |

**Rules for the build**
1. **Measure, don't claim.** Readings come from the real unit. Estimates are ranges with reasons and are labelled "Estimate". Simulated units are labelled "Simulated".
2. **Every PS demand has a page and a proof.** The `/proofs` wall lists each PS02 requirement next to a link that opens: a page, a test, or a video clip.
3. **Every vision module is visible**, as Built, Simulated or Future. `/roadmap` is our "honest limits" page.
4. **One app, one database, one device.** Next.js on Vercel, Neon Postgres, one ESP32 unit, plus a simulator for the fleet.
5. **The Bunker look throughout** (D-12): the same shell, sections, panels and motion, with our words and our colour.

---

## 1. Scope ladder: vision → prototype
Legend: ✅ built and real · 🧪 built, fed by simulated or replayed data (labelled) · 🔭 future scope, shown on `/roadmap` and in the deck

| Vision module | In the prototype | Status | Route |
|---|---|---|---|
| M1 Device & telemetry | One ESP32 unit: core + ambient temperature, moisture, weight, lid switch, tank float. HMAC-signed HTTPS every 60 s. Offline buffer is a stretch goal | ✅ | `/units/PWI-A` |
| | Secure element (ATECC608B), MQTT, OTA, 4G modem | 🔭 | `/roadmap` |
| M2 Stirring scheduler | Interval by phase, "stir due" alerts, stir command through the interlock. Motor is Tier 2 hardware; without it the operator stirs by hand and taps "Stirred", which is logged as manual | ✅ / 🧪 | `/units/…`, `/ops` |
| M3 Moisture loop | Formula → recommendation → operator approves on the phone → pump sprays → wait → re-measure → before/after saved | ✅ | `/correct` |
| M4 Batch lifecycle | Unique ID, Active → Curing → Ready → Harvested. A gate needs an operator plus a passed inspection | ✅ | `/b/[code]` |
| M5 Batch Passport | Append-only hash chain, QR code, public page, in-browser Verify, tamper demo | ✅ | `/p/[code]`, `/verify` |
| | Public timestamp anchoring (OpenTimestamps) | 🔭 | |
| M6 Quality & inspection | Checklist, germination-index calculator, photo upload, grade with its evidence. Lab-report upload field | ✅ | `/b/[code]#inspect` |
| M7 Inventory & marketplace | Bags from a harvest, listing, suggested buyers with reasons, "Indicative" price band, order, internal reuse | ✅ (demo buyers labelled) | `/market` |
| | Payments (UPI), delivery logistics | 🔭 | |
| M8 Compliance & impact | Society dashboard, totals traced to passports, CO₂e as a labelled estimate, compliance PDF/CSV | ✅ | `/s/PWI`, `/impact` |
| | Direct CPCB portal filing | 🔭 | |
| M9 Identity & access | 4 demo roles chosen on `/login` (no passwords). The server checks the role on every action | ✅ (demo auth) | all |
| | Real auth (Neon Auth OTP), row-level security, auditor role | 🔭 | |
| M10 Fleet console | 1 real + 5 simulated units across 2 societies; health, last seen, faults | ✅ + 🧪 | `/fleet`, `/live` |
| M11 Intelligence | Phase detector, grey-box maturity range with reasons, anomaly rules, moisture formula, all in TypeScript. Offline Python fit + conformal interval on simulated batches, reported honestly | ✅ / 🧪 | `/b/[code]`, `/model` |
| | Survival model on many real batches, contamination vision, copilot | 🔭 (copilot ⭐ if time) | `/roadmap` |
| Safety | Lid interlock, spray caps, tank-empty refusal, boot-safe outputs, stall cut-off (Tier 2) | ✅ | `/drill` |

## 2. PS02 coverage: every demand → feature → proof
| PS demand (VISION §1 D-ids) | Prototype feature | Shown at | Proof on `/proofs` |
|---|---|---|---|
| D1 real sensor data | ESP32 unit live | `/units/PWI-A` | live chip + "last reading 12 s ago" + unit photo |
| D2 safe operation | Firmware interlocks + caps | `/drill` | interlock video + native firmware tests |
| D3 stirring at intervals + alerts | Stir scheduler + alerts | `/ops`, `/units/…` | event log |
| D4 water quantity + re-check | Closed loop | `/correct` | correction record before → after |
| D5 maturity estimates, labelled | Range + reasons + "Estimate" tag | `/b/[code]` | `honesty.test.ts` |
| D6 anomalies / faults / stale / disconnected | Rule engine + fleet health | `/fleet`, `/drill` | each rule's test, sim fault scenarios |
| D7 unique ID + full journey | Passport chain | `/p/[code]` | Verify passes; tamper shows the broken event |
| D8 Active → Curing → Ready + approval | Stage rail with gates | `/b/[code]` | guard test |
| D9 evidence for quality claims | Grade shows its evidence; no "certified" without a lab report | `/b/[code]`, `/p/[code]` | grade rules test |
| D10 inventory, listings, buyers, prices, orders, reuse | Market | `/market` | order test (stock never negative) |
| D11 role-based access | 4 roles, checked server-side | role switch in the header | role test |
| D12 waste processed, compost produced, estimates | Impact page | `/impact`, `/s/PWI` | totals = sum of passports test |
| D13 one unit → many | Simulated fleet, multi-society data model | `/live`, `/fleet` | 6 units, 2 societies |
| D14 SWM 2026 compliance | Compliance pack | `/s/PWI` | sample PDF |

## 3. Architecture
```mermaid
flowchart LR
    subgraph Edge["Edge: the unit (real)"]
        S["DS18B20 ×2 · moisture · load cell · lid · float"] --> FW["ESP32 firmware<br/>safety FSM · HMAC sign · seq"]
        FW --> A["Pump (Tier 1) · stirrer (Tier 2)"]
    end
    SIM["Simulator (Node)<br/>5 units · fault scenarios · 60× time"] -- "same signed API" --> ING
    FW -- "HTTPS POST /api/device/ingest<br/>signed batch every 60 s" --> ING
    ING -- "commands in the response" --> FW
    subgraph App["Next.js on Vercel (one app)"]
        ING["Ingest: verify HMAC · seq · time window · quarantine"]
        ENG["Engine (TS): calibrate · phase · maturity · anomaly · moisture · grade · match"]
        CH["Chain: canonical JSON → SHA-256 → append"]
        UI["Pages: landing · live · fleet · unit · batch · correct · drill · passport · verify · market · impact · proofs · roadmap"]
        SSE["/api/stream (SSE)"]
    end
    ING --> ENG --> CH --> DB[("Neon Postgres")]
    DB --> UI
    DB --> SSE --> UI
    ML["ml/ (Python, offline)<br/>fit grey-box · conformal intervals"] -. "params JSON" .-> ENG
```

**What changed from the fuller `SYSTEM-ARCHITECTURE.md`:**
| Fuller build | Hackathon prototype | Why |
|---|---|---|
| Neon Auth OTP + RLS policies | Demo role picker, server-side role checks | Saves a day. D11 is still met; real auth is shown as future scope |
| Hourly Merkle summaries | Raw readings plus one `readings_hour` hash event | Same story, less code |
| Full inventory ledger and orders states | Bags → listing → order (placed/fulfilled) → reuse | Enough for D10 |
| visx/uPlot decision | One chart library, chosen in Q5 | |
| Copilot + vision checks | ⭐ only if time; fixture mode | Not a PS demand |

## 4. Hardware tiers
| Tier | Parts | ≈ ₹ | Must by |
|---|---|---|---|
| **1 Sensor node + spray** | ESP32, 2 × DS18B20, capacitive moisture v2.0, 4 × 50 kg load cell + HX711 (or 1 cell for a small platform), lid reed switch, float, 12 V pump + MOSFET, tank, 20 L insulated bucket, PSU, fuse | ≈ 3,500–4,500 | 20 Dec (start the real batch) |
| **2 Stirrer** | 12 V worm-gear motor, paddle shaft, INA219, e-stop, buzzer | ≈ 2,000–3,500 | 10 Jan |
| 3 Vision | Secure element, 4G, CO₂/NH₃, solar | — | 🔭 |
Wiring, pin map, calibration and the interlock test sheet: `HARDWARE.md` (unchanged). Without Tier 2 the stirrer shows as "manual stir logged" and the stall test is marked 🔭 on `/proofs`.

## 5. Data (cut-down schema, Drizzle)
`societies` · `units` (kind real/simulated/replay, last_seq, control profile) · `unit_secrets` (secret encrypted with AES-256-GCM under `UNIT_SECRET_KEY` from env, plus a SHA-256 fingerprint for display; HMAC checks need the secret itself, so a hash alone is not enough) · `calibrations` · `readings` (raw + calibrated; a hypertable if timescaledb loads, D-07) · `quarantine` · `batches` (stage, head_hash) · `batch_events` (append-only trigger, prev_hash, hash) · `commands` · `corrections` · `anomalies` · `inspections` · `bags` · `buyers` (demo flag) · `listings` · `orders` · `users` (demo, role).
Full column lists are in `DATA-MODEL.md`. Drop `memberships`, `audit_log`, `lab_reports` (lab file becomes a field on `inspections`) and `inventory_moves` (bags carry their status).

## 6. Engine (all TypeScript, `apps/web/src/lib/engine/`, pure functions with tests)
| File | Does | Honesty rule |
|---|---|---|
| `calibrate.ts` | raw → °C / % / kg with per-unit calibration | Shows the calibration date and r² on hover |
| `phase.ts` | Smooth core − ambient → mesophilic / thermophilic / cooling / curing | Phase change needs 3 h of agreement |
| `maturity.ts` | Grey-box progress (Haug-style k(T), constants marked to verify) + mass-loss nudge → range in days + reasons | Always `kind:"estimate"`, a range, ≥ 3 reasons, model version |
| `anomaly.ts` | TEMP_SENTINEL, FLATLINE, STALE, OFFLINE, TOO_HOT, TOO_WET/DRY, STALLED, WEIGHT_JUMP, ROBUST_Z | Each alert comes with a suggested action |
| `moisture.ts` | W = M(t − m)/(1 − t) water; D = M(m − t)/(t − d) dry matter; capped | The formula and its inputs are shown on the card |
| `stir.ts` | Interval by phase; "stir due" | |
| `grade.ts` | A (lab report meets FCO) / B (GI ≥ threshold + inspection) / C (inspection only, internal reuse) | Grade card lists its evidence |
| `match.ts`, `price.ts` | Buyer score with reasons; price band from `data/market/prices.json` | "Indicative" while `verified:false` |
| `chain.ts` | canonical(), hash(), verify(). The same code runs in the browser | |

## 7. Trust
- **Device → server:** per-unit HMAC-SHA256 over the raw body with seq and timestamp. Bad signature, replay or a gap → quarantine plus an `INGEST_REJECTED` anomaly.
- **Passport:** `hash_n = SHA-256(prev_hash ‖ canonical(event))`. `/p/[code]` recomputes it in the browser. `tools/tamper.mjs` edits one event so the demo shows the exact break.
- **Future (🔭):** ECDSA keys inside a secure element, daily public timestamp anchoring, signed firmware.

## 8. Roles (demo)
`/login` offers four cards: **Operator (Raju)**, **Society admin (Sunita)**, **Buyer (Meera)**, **Platform admin**. Picking one sets a signed cookie. Every server action checks the role (`requireRole()`), and the header shows the current role with a switcher. Passports and the landing page are public. Real auth: 🔭.

## 9. Labels (one component, `DataTag`, reused from Bunker)
| Kind | Looks | Used for |
|---|---|---|
| `live` | dot + "live 12 s ago" | Real unit data |
| `sim` | grey chip "Simulated" | Simulator units, everywhere they appear |
| `replay` | grey chip "Replay" | Recorded batch played back |
| `drill` | amber DRILL banner | `/drill` actions |
| `demo` | chip "Demo data" | Fictional buyers, sample societies |
| `estimate` | slate dashed + "Estimate" | Any engine estimate |
| `future` | outline chip "Future scope" | Roadmap items shown in the UI |

## 10. Demo safety
- **Wi-Fi fails:** the unit buffers if Tier 1+ buffer is done. The app has a "Replay" switch that plays the recorded batch, labelled. A backup screen recording is ready.
- **Hardware fails:** the simulated units keep every page alive, and the interlock video is on `/drill`.
- **Neon cold start:** warm the database before presenting (`/api/health` ping); the landing page shows cached numbers with their "as of" time.

## 11. Repo layout
```
apps/web/            Next.js (shell ported from ~/bunker/apps/web, see PROTOTYPE-UI-MAP §6)
  src/app/(site)/    public: landing, live, how/*, proofs, roadmap, p/[code], verify, model, docs
  src/app/(app)/     signed-in demo: ops, units/[id], b/[code], correct, drill, market, s/[society], impact, fleet
  src/lib/engine/    pure TS engine + tests
  src/lib/ui/        live hooks (polling + SSE), DataTag kinds
firmware/            PlatformIO (Arduino-ESP32), safety FSM + native tests
sim/                 simulator + replay
ml/                  offline Python: fit_greybox.py, conformal.py, report.md
data/                calibration/, recorded/, fco/, market/, models/
tools/               provision-unit, sign-sample, tamper/untamper, print-label, shoot
```
