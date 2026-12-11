---
doc: system-architecture (prototype)
status: planned
last_updated: 2026-12-11
---
> **Reference only (D-14).** The hackathon build follows `03-SYSTEM/PROTOTYPE-ARCHITECTURE.md` and `04-DELIVERY/PROTOTYPE-BUILD-PLAN.md`. Use this file for depth or after the event.


# CompostIQ prototype: system architecture
**Goal:** one real unit on the table and a deployed web app that runs one batch from peel to sold bag: real signed sensor data, safe stirring and spraying, a closed moisture loop, an honest maturity estimate, a Batch Passport anyone can verify, a marketplace, a compliance PDF, and 4 roles. Five simulated units around the real one show the fleet story, and they are **always labelled "Simulated"**.

The full production design is `VISION-ARCHITECTURE.md` (for the deck). **This file is what we build.** Where they differ, `04-DELIVERY/DECISIONS.md` says why. Hardware: `HARDWARE.md`. Requirements: `02-PRODUCT/PRD.md`.

---

## 1. Principles (hard rules for the build)
1. **Measure, don't claim.** Measured values come from a signed reading. Estimates carry `kind:"estimate"`, a range, reasons and a model version, and the UI says "Estimate". A test fails the build if any component renders an estimate without the label.
2. **The device is the safety authority.** The server can only *request* a stir or spray. Firmware checks interlocks and may refuse; refusals are logged and shown.
3. **Raw first.** Store raw ADC and load-cell counts. Calibration is versioned data applied on read and on ingest; recomputing is always possible.
4. **Append-only passport.** `batch_events` can't be updated or deleted (trigger + grants). Corrections are new events.
5. **Same path for real and simulated.** Simulated units post through the same signed ingest API with their own keys. The only difference is `units.kind = 'simulated'`, which the UI shows everywhere.
6. **Fixture mode by default** for any paid API (LLM, vision): `LLM_MODE=fixture` in dev, tests and the public link.
7. **One bright moment:** the Batch Passport (see DESIGN-SYSTEM §0). Everything else stays quiet.

---

## 2. Scope (prototype requirement table)
IDs match `PRD.md`. ✅ = build · ⭐ = stretch · ❌ = vision only.

| PR | Maps to | Requirement | In prototype | Acceptance |
|---|---|---|---|---|
| PR-01 | FR-01/02/07 | Physical unit: wet drum + separate dry bin, load cell platform, lid label | ✅ | Photo + known-weight check |
| PR-02 | FR-04/05/06 | ESP32 reads 2× DS18B20, capacitive moisture, HX711; sends every 60 s (5 s while acting) | ✅ | Live chart on `/units/[id]` |
| PR-03 | FR-08 | HMAC-SHA256 signed batches of readings, monotonic `seq`; bad sig/seq → quarantine table + alert | ✅ | `tests/ingest.test.ts` + live tamper demo |
| PR-04 | FR-09 | Offline ring buffer (LittleFS) and ordered drain | ⭐ | Router-off test |
| PR-05 | FR-10/11/12 | Batches, ID format, stage machine with role-checked transitions | ✅ | `tests/batch.test.ts` |
| PR-06 | FR-13/14 | Stir scheduler (firmware default interval + server recommendation) + "stir due" alert + manual stir | ✅ | Stir event appears in timeline |
| PR-07 | FR-15/16/17 | Moisture loop: recommend (formula shown) → approve → spray/stir → settle 10 min → re-measure → correction outcome | ✅ | Correction card before → after |
| PR-08 | FR-18 | Firmware interlocks S-1…S-5 (HARDWARE.md §6) | ✅ | Interlock test video |
| PR-09 | FR-20/21 | Anomaly rules (sentinels, flat-line, stale, out-of-band, weight jump) + suggested action | ✅ | `tests/anomaly.test.ts`, simulator fault scenarios |
| PR-10 | FR-22/24 | Maturity estimate v0: phase detector + grey-box thermal-time model + range + reasons | ✅ | `tests/maturity.test.ts` on simulated curves |
| PR-11 | FR-23 | Output prediction (mass-balance range) | ⭐ | Predicted vs actual on harvest |
| PR-12 | FR-25/27/28 | Inspection (checklist, photos, germination index) → approve → harvest weight → grade | ✅ | Can't list without inspection |
| PR-13 | FR-26 | Batch Passport public page + QR + in-browser chain verify | ✅ | Tamper → break shown at the right event |
| PR-14 | FR-29/31/32/33 | Inventory ledger, listings, buyer match with reasons, price band, orders, internal reuse | ✅ | Order flow test |
| PR-15 | FR-30 | Society dashboard with all PS widgets | ✅ | Screenshot review |
| PR-16 | FR-34/35 | Impact page (measured) + CO₂e estimate (labelled) | ✅ / ⭐ | Totals match passports |
| PR-17 | FR-36 | Compliance PDF + CSV for a period | ⭐ | Download works |
| PR-18 | FR-37 | Fleet console with 1 real + 5 simulated units | ✅ | Map + health table |
| PR-19 | FR-40–43 | 4 roles: login + server checks + Postgres RLS | ✅ | `tests/rbac.test.ts` per role |
| PR-20 | FR-03 | Intake photo → vision LLM flags contaminants (fixture in tests) | ⭐ | Demo photo flagged |
| PR-21 | FR-38 | Copilot drawer on batch page (tools only, numeric verifier) | ⭐ | Cited answer |
| PR-22 | — | Replay mode: play a recorded real batch at speed for the demo (labelled "Replay") | ✅ | Toggle on unit page |
| — | — | MQTT, secure element, OTA, WhatsApp, Rust/Go services, survival model, anchoring | ❌ | VISION only |

---

## 3. Architecture

```mermaid
flowchart TB
    subgraph Edge["Edge"]
        ESP["ESP32 unit (firmware/, C++ Arduino-ESP32 via PlatformIO)<br/>sensors · safety FSM · scheduler · HMAC sign · buffer"]
        SIM["Simulator (sim/, TypeScript)<br/>5 virtual units · grey-box curves · seeded faults"]
        REP["Replay (sim/replay.ts)<br/>recorded real batch at N× speed"]
    end
    subgraph App["Next.js app on Vercel (apps/web)"]
        subgraph API["Route handlers (Node runtime)"]
            I1["POST /api/device/ingest<br/>verify HMAC · seq · ts → readings + events<br/>← returns pending commands"]
            I2["POST /api/device/ack"]
            L1["GET /api/units/[id]/live (SSE)"]
            B1["/api/batches/* · transitions · corrections"]
            Q1["/api/inspections · /api/harvest"]
            M1["/api/listings · /api/orders · /api/match"]
            P1["GET /api/passports/[code] (public)"]
            C1["GET /api/compliance/[society]?period="]
            AI["/api/intake-photo · /api/chat (fixture | live)"]
        end
        subgraph Engine["src/lib/engine (pure TS, unit-tested)"]
            E1["calibrate.ts"]
            E2["anomaly.ts"]
            E3["phase.ts · maturity.ts"]
            E4["moisture.ts · stir.ts"]
            E5["chain.ts (SHA-256 hash chain)"]
            E6["match.ts · price.ts · grade.ts"]
            E7["impact.ts · compliance.ts"]
        end
        UI["Pages: /login · /s/[society] · /units/[id] · /batches · /b/[code]<br/>/ops (operator, mobile) · /market · /p/[code] (public) · /fleet · /compliance"]
    end
    subgraph Data["Neon Postgres (Drizzle)"]
        D1[("readings (Timescale hypertable if enabled)")]
        D2[("batches · batch_events (append-only)")]
        D3[("commands · corrections · inspections")]
        D4[("inventory_moves · listings · orders · buyers")]
        D5[("users · memberships · RLS policies")]
        D6[("quarantine · anomalies · estimates")]
    end
    ML["ml/ (Python, offline)<br/>fit grey-box constants · conformal calibration<br/>→ data/models/maturity-v0.json"]
    ESP -- "HTTPS + X-CIQ-Signature" --> I1
    SIM -- "same API, own keys" --> I1
    REP -- "same API, replay keys" --> I1
    I1 --> Engine
    API --> Engine
    Engine --> Data
    API --> Data
    UI --> API
    ML -. "params JSON" .-> E3
```

### 3.1 Device ↔ server protocol (prototype: HTTPS, signed)
`[DECISION D-02]` HTTPS instead of MQTT for the prototype: Vercel functions can't hold a broker subscription, and the PS allows "MQTT or HTTP". The device pulls commands in the ingest response, so no inbound connection is needed.

```mermaid
sequenceDiagram
    participant U as ESP32
    participant API as /api/device/ingest
    participant DB as Postgres
    U->>U: every 60 s: read sensors (median of 5), check sentinels
    U->>API: POST body {unit, seq_from, seq_to, fw, readings[], events[]}<br/>header X-CIQ-Signature: hex(HMAC-SHA256(unit_secret, raw_body))<br/>header X-CIQ-Timestamp: epoch_s
    API->>API: constant-time compare sig · |now − ts| ≤ 300 s · seq_from = last_seq + 1
    alt bad
        API->>DB: insert quarantine(raw, reason)
        API-->>U: 401 {reason}
    else ok
        API->>DB: insert readings (raw + calibrated) · events → batch_events (hash chained)
        API->>API: engine: anomaly rules, stir due?, moisture band?
        API->>DB: anomalies · recommendations
        API-->>U: 200 {ack_seq, commands:[{id, kind:"spray", ml:900, expires_at}]}
    end
    U->>U: safety FSM checks each command → run or refuse
    U->>API: next POST carries events: cmd_started / cmd_done / cmd_refused(reason)
```
- Body example:
```json
{
  "unit": "PWI-A",
  "fw": "0.3.1",
  "seq_from": 812, "seq_to": 813,
  "readings": [
    { "seq": 812, "ts": 1768201200, "t_core_c": 41.25, "t_amb_c": 29.5, "moist_raw": 1873, "load_raw": 845123, "motor_ma": 0, "lid": "closed" },
    { "seq": 813, "ts": 1768201260, "t_core_c": 41.31, "t_amb_c": 29.5, "moist_raw": 1869, "load_raw": 845101, "motor_ma": 0, "lid": "closed" }
  ],
  "events": [ { "seq": 813, "ts": 1768201255, "type": "stir_done", "data": { "cmd_id": "c_01J…", "secs": 120, "peak_ma": 1430 } } ]
}
```
- Readings and events share one `seq` counter per unit so ordering is total. The server stores `last_seq` per unit.
- Secrets: one 32-byte secret per unit, generated by `tools/provision-unit.mjs`, printed once, flashed into NVS; only its SHA-256 and the secret encrypted with `UNIT_KEY_ENC` live in the DB. `[DECISION D-03]`

### 3.2 Live updates
`GET /api/units/[id]/live` is a Server-Sent Events stream: it polls the latest reading + unit state every 2 s and pushes only on change. The client reconnects automatically (`EventSource`). Good enough for ≤ 50 viewers; vision uses Redis pub/sub.

### 3.3 The moisture loop in code
```ts
// src/lib/engine/moisture.ts (pure, unit-tested)
export function recommend(input: { massKg: number; m: number; target: Band; dryMatterMoisture: number; caps: Caps }): Recommendation {
  // m, target.mid, dryMatterMoisture are fractions (0..1)
  if (input.m < input.target.low) {
    const t = input.target.mid;
    const waterKg = (input.massKg * (t - input.m)) / (1 - t);        // W = M(t − m)/(1 − t)
    const ml = Math.min(Math.round(waterKg * 1000), input.caps.perCycleMl);
    return { kind: "spray", ml, formula: "W = M(t − m)/(1 − t)", inputs: { M: input.massKg, m: input.m, t }, capped: ml < waterKg * 1000 };
  }
  if (input.m > input.target.high) {
    const t = input.target.mid, d = input.dryMatterMoisture;
    const dryKg = (input.massKg * (input.m - t)) / (t - d);           // D = M(m − t)/(t − d)
    return { kind: "add_dry", kg: round1(dryKg), formula: "D = M(m − t)/(t − d)", inputs: { M: input.massKg, m: input.m, t, d }, plusStirSecs: 120 };
  }
  return { kind: "none" };
}
```
Then: operator approves (or auto if the unit's profile allows) → command → device runs (or refuses) → server schedules a **re-measure check 10 min after `cmd_done`** (checked on each ingest; no cron needed) → `corrections` row with `before`, `action`, `after`, `outcome: improved | no_change | worse`. Two non-improvements in a row → "Inspect" alert.

### 3.4 Maturity estimate v0 (what "AI-assisted" means in the prototype)
1. **Smooth** core and ambient temperature (rolling median, 15 min). ΔT = core − ambient.
2. **Phase detector** (`phase.ts`): mesophilic (ΔT rising, core < 45 °C), thermophilic (core ≥ 45 °C), cooling (core falling from peak, ΔT > 3 °C), curing (|ΔT| ≤ 3 °C for ≥ 48 h and no reheating after stirs). Thresholds in `data/models/maturity-v0.json`.
3. **Grey-box progress** (`maturity.ts`): integrate the Haug-style temperature factor over time to get "effective degradation days"; progress = 1 − exp(−k₂₀ · Σ f(T)·Δt). `k₂₀` starts from the literature prior in the params file and is nudged per batch by observed mass loss (simple least squares on the last 48 h).
4. **Range:** run the model with `k₂₀` at its 10th and 90th percentile (from `ml/` calibration on simulated + any real batches) → days-to-ready range. Coverage is measured, not assumed (`ml/report.md`).
5. **Reasons:** template strings from the computed features ("4.1 days above 55 °C", "within 3 °C of ambient for 52 h", "mass down 38% since intake closed", "no thermophilic phase: small batch, estimate is wider").
6. Output follows the `Estimate` contract (§4). It can set `suggest_stage: "ready_for_harvest"`; only an approved inspection moves the batch.

`ml/` (Python, offline, not deployed): `fit_greybox.py` (scipy least squares on simulated + real batches), `conformal.py` (split conformal on held-out batches), `report.md` (coverage numbers for the deck, real only once real batches exist).

### 3.5 Anomaly rules v0 (`anomaly.ts`)
| Code | Rule | Severity | Suggested action |
|---|---|---|---|
| `TEMP_SENTINEL` | core or ambient == 85.0 or == −127.0 | warn | "Check temperature probe wiring" |
| `FLATLINE` | a sensor's raw value unchanged for ≥ 30 readings | warn | "Sensor may be stuck; inspect" |
| `STALE` | no ingest for > 3× interval | risk | "Unit offline since 14:05" |
| `TOO_HOT` | core > 70 °C | risk | "Stir now to cool; check moisture" (fire-risk note if moisture < 40%) |
| `STALLED` | in active phase, ΔT < 2 °C for 24 h | warn | moisture-dependent: spray X ml or add Y kg dry leaves |
| `TOO_WET` / `TOO_DRY` | moisture outside band for 2 h | warn | from `moisture.ts` |
| `WEIGHT_JUMP` | |Δweight| > 0.5 kg with no lid-open event within ±2 min | risk | "Unexplained weight change; inspect" |
| `ROBUST_Z` | |x − median₂₄ₕ| / (1.4826·MAD₂₄ₕ) > 4 on ΔT | info | "Unusual reading; watching" |

### 3.6 Batch Passport chain (`chain.ts`)
```ts
canonical(e) = JSON.stringify(sortKeysDeep({ batch: e.batch_code, seq: e.seq, type: e.type, at: e.created_at, actor: e.actor_kind + ":" + e.actor_ref, data: e.payload }))
hash_i = sha256hex(canonical(e_i) + hash_{i-1})   // hash_0 prev = "0"×64
```
- The ingest and every action route append events inside one DB transaction that reads the current head with `SELECT … FOR UPDATE` on the batch row (no forks).
- Hourly reading summaries are events (`readings_hour` with min/max/mean and a SHA-256 over that hour's raw rows), so the passport covers sensor data without storing every reading in the chain.
- `/p/[code]` loads events and verifies in the browser with `crypto.subtle.digest('SHA-256', …)` using the same `canonical()` (shared module, tested for byte-equality server vs browser).
- Demo: `tools/tamper.mjs <code> <seq>` edits one payload **with a superuser connection, bypassing the trigger**, to show the break; `tools/untamper.mjs` restores it.

### 3.7 Marketplace logic
- `grade.ts`: A if lab report meets FCO limits; B if germination index ≥ 80% + inspection pass `[ASSUMED threshold, Q-09]`; C if inspection only (internal reuse only, not listable to outside buyers).
- `match.ts`: score = 0.4·distanceScore + 0.3·quantityFit + 0.2·gradeFit + 0.1·reliability; returns top 3 with reason strings.
- `price.ts`: band = base[grade] × quantity factor; `base` from `data/market/prices.json` with `verified:false` until Q-07 is answered; UI says "Indicative".

### 3.8 Roles and access
- **Auth:** Neon Auth (Better Auth on the Neon branch) with email OTP; seeded demo accounts per role. `[DECISION D-04]`, confirm the setup with the `neon-auth` skill at P0.
- **Checks:** every route handler calls `requireRole(session, society, allowed[])`. Postgres RLS on tenant tables uses `current_setting('app.society_ids')` set per request; tests run each role against each route (`tests/rbac.test.ts`).
- Public routes: `/p/[code]`, `/api/passports/[code]` (rate-limited, read-only, no personal data beyond operator first name or "Operator #n").

### 3.9 AI calls (optional, fixture by default)
- `/api/intake-photo`: vision model returns `{findings:[{label:"plastic"|"glass"|"metal"|"other", box, confidence}]}` validated with zod; advisory only.
- `/api/chat`: copilot with tools (`get_batch`, `get_readings_summary`, `get_estimate`, `get_corrections`); every number in the answer must appear in a tool result (`verify.ts` strips sentences that fail).
- Provider and model: owner's choice (Q-10). Load the `claude-api` skill before writing `src/lib/llm/*` if it's Claude.

---

## 4. Data contracts (`src/lib/schema.ts`, zod)
```ts
Reading      { unitId: string; seq: number; ts: Date; tCoreC: number | null; tAmbC: number | null; moistRaw: number | null; moistPct: number | null; loadRaw: number | null; weightG: number | null; motorMa: number | null; lid: "open" | "closed"; verified: true }
DeviceEvent  { seq: number; ts: number; type: "stir_started" | "stir_done" | "spray_started" | "spray_done" | "cmd_refused" | "fault" | "fault_reset" | "lid_open" | "lid_closed" | "boot" | "intake_closed"; data: Record<string, unknown> }
Command      { id: string; unitId: string; kind: "stir" | "spray"; params: { secs?: number; ml?: number }; status: "queued" | "sent" | "running" | "done" | "refused" | "expired"; refusedReason?: string; requestedBy: string; expiresAt: Date }
Batch        { id: string; code: string; unitId: string; societyId: string; stage: "open" | "active" | "curing" | "ready_for_harvest" | "harvested" | "packaged" | "quarantined"; source: string; wasteType: string[]; startMassG: number; openedAt: Date; headHash: string }
BatchEvent   { batchId: string; seq: number; type: string; actorKind: "unit" | "user" | "system"; actorRef: string; payload: unknown; prevHash: string; hash: string; createdAt: Date }
Estimate     { kind: "estimate"; what: "maturity" | "output" | "co2e"; value: unknown; range: unknown; reasons: string[]; modelVersion: string; createdAt: Date }
Recommendation { kind: "spray" | "add_dry" | "stir" | "inspect" | "none"; ml?: number; kg?: number; secs?: number; formula?: string; inputs?: Record<string, number>; reason: string }
Correction   { batchId: string; before: { m: number; massKg: number }; action: Recommendation; after?: { m: number }; outcome?: "improved" | "no_change" | "worse" }
Inspection   { batchId: string; checklist: Record<string, boolean>; germinationIndex?: number; photos: string[]; result: "pass" | "fail"; by: string }
Listing      { batchId: string; qtyG: number; grade: "A" | "B"; priceBand: { lowInrPerKg: number; highInrPerKg: number; verified: boolean }; status: "open" | "reserved" | "sold_out" }
Order        { listingId: string; buyerId: string; qtyG: number; status: "created" | "confirmed" | "packed" | "dispatched" | "delivered" | "cancelled"; kind: "sale" | "internal_reuse" }
```

---

## 5. Stack (pinned majors; check exact versions with Context7 at P0)
| Need | Choice | Why |
|---|---|---|
| Firmware | **C++ on Arduino-ESP32 core via PlatformIO**; libs: OneWire, DallasTemperature, HX711 (bogde), Adafruit INA219, ArduinoJson, mbedtls (built in) for HMAC, LittleFS, Preferences (NVS) | Fastest path to a reliable demo; FreeRTOS tasks still available. ESP-IDF in vision `[D-05]` |
| App + API | **Next.js (App Router), TypeScript strict**, Node runtime routes | One deploy; SSE; server components |
| Styling | Tailwind CSS v4 with tokens from DESIGN-SYSTEM | Tokens in one place |
| Components | shadcn/ui primitives restyled to our tokens (shadcn MCP in `.mcp.json`) | Accessible, source we own |
| Charts | **visx** or uPlot for time series (decide in P5 after a 20-min spike) | Fine control for the temperature "fingerprint"; uPlot is tiny and fast for live data |
| Motion | Motion (`motion/react`), one easing curve | Passport seal moment only |
| DB | **Neon Postgres** + **Drizzle ORM** + drizzle-kit migrations; `timescaledb` hypertable for `readings` if the extension enables on our PG version, plain indexed table otherwise | Branch per risky migration; one store |
| Auth | Neon Auth (Better Auth) | Built into the Neon branch |
| Validation | zod everywhere (device body, API I/O, LLM output) | |
| Crypto | Node `crypto` (HMAC, SHA-256) server; WebCrypto in browser | No extra deps |
| QR | `qrcode` (server SVG) | Passport QR on labels |
| PDF | `@react-pdf/renderer` | Compliance pack, bag labels |
| Simulator | TypeScript (`sim/`), runs locally or as a Vercel cron for 5 simulated units | Same signed path |
| ML (offline) | Python 3.12, numpy, scipy, pandas, (later) lifelines, MAPIE | Fit constants; measure coverage |
| Tests | Vitest (engine, ingest, rbac, chain), Playwright (flows + screenshots), PlatformIO native tests for firmware logic (safety FSM compiled for host) | Safety logic tested off-device too |
| Deploy | Vercel + Neon | Push to deploy |

**Env (names only; values in `.env`):** `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `UNIT_KEY_ENC`, `NEON_AUTH_*` (per the Neon Auth setup), `LLM_MODE=fixture|live|record`, `LLM_API_KEY`, `DEMO_PASSCODE`, `SIM_ENABLED=1`.

---

## 6. Repo layout
```
quasar-compostiq/
├─ AGENTS.md · CLAUDE.md · README.md · .mcp.json · .env.example
├─ docs/                          ← the notebook (read 00-START-HERE.md first)
├─ apps/web/                      ← Next.js app
│  ├─ src/app/ (login) · s/[society]/ · units/[id]/ · batches/ · b/[code]/ · ops/ · market/ · p/[code]/ · fleet/ · compliance/
│  │         api/device/{ingest,ack}/ · api/units/[id]/live/ · api/batches/… · api/inspections/ · api/harvest/
│  │         api/listings/ · api/orders/ · api/match/ · api/passports/[code]/ · api/compliance/[society]/ · api/intake-photo/ · api/chat/
│  ├─ src/components/ ui/ · charts/ (Fingerprint, LiveGauge) · passport/ (Passport, ChainVerify, Seal) · batch/ · ops/ · market/
│  ├─ src/lib/ schema.ts · db/ (drizzle schema, rls.ts) · auth.ts · engine/ (calibrate, anomaly, phase, maturity, moisture, stir, chain, match, price, grade, impact, compliance) · llm/ (client, fixtures, verify)
│  └─ tests/ ingest · chain · moisture · maturity · anomaly · batch · rbac · market · honesty (estimate label)
├─ firmware/                      ← PlatformIO project
│  ├─ platformio.ini
│  ├─ src/ main.cpp · sensors.cpp · safety.cpp · actuators.cpp · scheduler.cpp · comms.cpp · buffer.cpp · config.h
│  └─ test/ test_safety/ (native env: FSM + caps)
├─ sim/                           ← simulator + replay (TS)
│  ├─ model.ts (grey-box curves + noise) · units.ts · faults.ts · run.ts · replay.ts
├─ ml/                            ← offline Python
│  ├─ fit_greybox.py · conformal.py · report.md · requirements.txt
├─ data/
│  ├─ calibration/ (moisture-<unit>.json, load-<unit>.json, evidence photos)
│  ├─ models/ maturity-v0.json
│  ├─ market/ prices.json · buyers.json (seed)
│  ├─ fco/ city-compost-2009.json · city-compost-2024-amend.json (verified flags)
│  ├─ recorded/ batch-<code>.jsonl (real recordings for replay)
│  └─ fixtures/ (LLM)
└─ tools/ provision-unit.mjs · tamper.mjs · untamper.mjs · shoot.mjs · check-docs.mjs · handoff.mjs · print-label.mjs
```

---

## 7. Security and safety (prototype level)
- Device secret never in git; provisioned per unit; HMAC compared in constant time; `seq` and timestamp window stop replays.
- Public passport shows no phone numbers or emails.
- Uploads: type/size limits, stored in object storage (or Neon-adjacent blob) with signed URLs; photo text never treated as instructions.
- Rate limit on `/api/device/*` per unit and on public routes per IP.
- `batch_events`: `BEFORE UPDATE OR DELETE` trigger raises; app role has INSERT/SELECT only.
- Physical: interlock test sheet before every demo (HARDWARE.md §6); low-voltage DC only; e-stop on the box.
- Footer on public pages: "Estimates are labelled. Quality grades show their evidence. Not a certification."

## 8. Performance budgets
| Metric | Budget |
|---|---|
| Ingest handler | ≤ 150 ms p95 for a 2-reading body |
| Sensor → chart | ≤ 5 s (60 s cadence idle; 5 s while acting) |
| First-load JS on `/p/[code]` (public, phones) | ≤ 150 KB gzip |
| Lighthouse mobile on `/p/[code]` and `/ops` | Perf ≥ 90, A11y ≥ 95 |
| Chain verify in browser, 2,000 events | ≤ 1 s on a mid phone |

## 9. Deliberately not built (lives in VISION)
MQTT/EMQX, Rust ingest, Go services, secure element + ECDSA, OTA, WhatsApp, survival model + conformal on real fleet data, OpenTimestamps anchoring, contamination model on the edge, 4G modem, per-flat tracking, payments.
