---
doc: build-plan (prototype)
status: live checklist
last_updated: 2026-12-11
---
> **Reference only (D-14).** The hackathon build follows `03-SYSTEM/PROTOTYPE-ARCHITECTURE.md` and `04-DELIVERY/PROTOTYPE-BUILD-PLAN.md`. Use this file for depth or after the event.


# CompostIQ prototype: build plan
**Target:** by **18 Dec** a deployed app with simulated units (screens for the deck and video); by **10 Jan** the real unit sending signed data and the full loop working; **23–24 Jan** refine on site with the judges' feedback.
**Read first:** `03-SYSTEM/SYSTEM-ARCHITECTURE.md` (what), `03-SYSTEM/DESIGN-SYSTEM.md` (look), `03-SYSTEM/HARDWARE.md` (unit). Tick boxes as you go; this file is the live checklist.
**Open rule question:** whether code and data built before 23 Jan may be shown (Q-01). Until answered, build anyway (we need screens for the deck and video) and keep every commit dated in git so we can show the history honestly.

## How to run each phase (token rules)
- **Plan with Opus, build with Sonnet.** `/model sonnet` per phase. Opus only for: P2.6 chain + ingest review, P4.7 engine review, final review.
- **One phase per session.** At phase end: tick boxes, update `CURRENT-STATE.md`, one SESSION-LOG entry, `state.json`, then `/compact`.
- **Find before you read:** `graft ask` / `graft skeleton` / `rg`; read line ranges. `graft build .` after each phase.
- **Library docs via Context7**, not web search. Exa only in P1 (≤ 6 queries: buyer list, prices, FCO amendment).
- **No paid calls in dev or tests.** `LLM_MODE=fixture`.
- **Screenshots only of routes you changed**, desktop + mobile: `node tools/shoot.mjs docs/screens/p<N> <routes> light`. Look at them before ticking a visual check.
- Neon: run risky migrations on a branch first (`neon-postgres` skill); never on `main` directly.

## Cut lines (if time runs short)
| Time available | Build | Skip |
|---|---|---|
| Deck-only (by 18 Dec) | P0, P1, P2, P3, P4 (maturity + anomaly), P6, P8 passport | firmware, marketplace, compliance |
| Full prototype (by 10 Jan) | Everything ✅ in SYSTEM-ARCHITECTURE §2 | ⭐ stretch |
| On-site 36 h | Judges' feedback + ⭐ items + polish | New big modules |

## Difficulty ranking
① **P2 Ingest + passport chain** ★★★★★ (integrity is the product) · ② **P4 Engine** ★★★★★ (maturity, anomaly, moisture: correctness and honesty) · ③ **P5 Firmware + safety** ★★★★☆ · ④ **P7 Control loop end to end** ★★★★☆ · ⑤ **P8 Inspection + passport page** ★★★★☆ · ⑥ P1 Data + RLS ★★★☆☆ · ⑦ P3 Simulator ★★★☆☆ · ⑧ P6 Live UI ★★★☆☆ · ⑨ P9 Marketplace ★★★☆☆ · ⑩ P10 Dashboard/fleet/compliance ★★★☆☆ · ⑪ P11 AI extras ★★☆☆☆ · ⑫ P0/P12 ★☆☆☆☆
Order below follows dependencies, not difficulty, so nothing breaks. P5 (firmware) runs in parallel from day 1 with the hardware lead.

```mermaid
flowchart LR
    P0["P0 Setup"] --> P1["P1 Data + RLS"] --> P2["P2 Ingest + chain"] --> P3["P3 Simulator"] --> P4["P4 Engine"]
    P4 --> P6["P6 Live UI"] --> P7["P7 Control loop"] --> P8["P8 Inspect + passport"] --> P9["P9 Market"] --> P10["P10 Dashboard · fleet · compliance"] --> P12["P12 Polish + deploy"]
    P5["P5 Firmware (parallel)"] --> P7
    P10 --> P11["P11 AI extras ⭐"] --> P12
```

---

## P0: Setup ★☆☆☆☆ (≈ 45 min)
**Skills:** none. **Model:** Sonnet.
- [ ] 0.1 pnpm workspace: `apps/web` (create-next-app: TS strict, Tailwind, App Router, `src/`), `sim/`, `ml/`, `firmware/` (empty PlatformIO project), `tools/` (keep kit tools). Root `README.md` per the tidy-repo rule (what, how to run, folder map, status).
- [ ] 0.2 Install web deps: `drizzle-orm @neondatabase/serverless zod motion sonner lucide-react qrcode @react-pdf/renderer` + dev `drizzle-kit vitest @playwright/test`. Check versions via Context7.
- [ ] 0.3 Neon project (owner creates or approves; Q-13): `DATABASE_URL` (pooled) + `DATABASE_URL_UNPOOLED`. Try `CREATE EXTENSION timescaledb;` and record the result in DECISIONS (D-07).
- [ ] 0.4 Neon Auth set up with the `neon-auth` skill; email OTP; one test login works.
- [ ] 0.5 Tokens from DESIGN-SYSTEM §2 into `globals.css` + `@theme`; fonts via `next/font`; shadcn init, then restyle defaults to our tokens.
- [ ] 0.6 `.env.example` (names only), `.gitignore` covers `.env*`, `data/recorded/*.raw`, `docs/screens/tmp`.
- [ ] 0.7 Vitest + Playwright config; `pnpm test` runs. `graft build .`
**Accept:** `pnpm dev` shows the empty shell with our fonts and paper background; login works. **Visual:** screenshot `/`.

## P1: Data model + RLS + seed ★★★☆☆ (≈ 2 h)
**Skills:** `neon-postgres`. **Model:** Sonnet.
- [ ] 1.1 Drizzle schema per `DATA-MODEL.md`: orgs, societies, units, unit_secrets, calibrations, readings, batches, batch_events, commands, corrections, inspections, lab_reports, estimates, anomalies, quarantine, inventory_moves, listings, buyers, orders, users/memberships, audit_log.
- [ ] 1.2 Migration on a Neon branch; `readings` as a hypertable if D-07 says yes, else table + `(unit_id, ts desc)` index.
- [ ] 1.3 Append-only: trigger `batch_events_no_update_delete` (raise exception) + app role grants INSERT/SELECT only on `batch_events`, `audit_log`, `inventory_moves`.
- [ ] 1.4 RLS policies on tenant tables using `current_setting('app.society_ids', true)`; helper `withTenant(session, fn)` sets it per transaction.
- [ ] 1.5 Seed: 1 org, 2 societies (Powai "PWI", Ghatkopar "GKP"), 1 real unit `PWI-A` (kind real), 5 simulated units (kind simulated) across both, 6 buyers (nurseries/farms with locations `[ASSUMED, fictional, labelled demo]`), 4 users (one per role).
- [ ] 1.6 `data/fco/*.json` (both versions with `verified` flags), `data/market/prices.json` (`verified:false`), `data/models/maturity-v0.json` (initial constants with source notes).
- [ ] 1.7 `tests/db.test.ts`: append-only trigger blocks UPDATE; RLS hides society GKP from a PWI operator.
**Accept:** tests green on the branch; merge migration to main.

## P2: Ingest + passport chain ★★★★★ (≈ 3 h) — the integrity core
**Skills:** none. **Model:** Sonnet; **Opus reviews 2.6**.
- [ ] 2.1 `tools/provision-unit.mjs <code>`: makes a 32-byte secret, prints it once (for firmware NVS / sim config), stores hash + encrypted secret.
- [ ] 2.2 `src/lib/engine/chain.ts`: `canonical()`, `hashEvent()`, `appendEvent(tx, batchId, event)` (locks the batch row, reads head, computes hash, inserts, updates head). Shared with the browser (no Node-only APIs in `canonical`).
- [ ] 2.3 `POST /api/device/ingest`: zod body; HMAC check (constant time); timestamp window ±300 s; `seq_from == last_seq + 1` (gap → 409 with `expected_seq` so the device resends from there); calibrate; insert readings; device events → `appendEvent`; return pending commands (mark `sent`).
- [ ] 2.4 Quarantine path: bad sig / replay / malformed → `quarantine` row + anomaly `INGEST_REJECTED`; never silently dropped.
- [ ] 2.5 Hourly summary event `readings_hour` (min/max/mean + SHA-256 of that hour's raw rows), written on the first ingest after the hour turns.
- [ ] 2.6 Tests `tests/ingest.test.ts` + `tests/chain.test.ts`: good body stored; flipped byte → 401 + quarantine; replayed seq → rejected; gap → 409; chain verifies; editing any event (superuser) breaks verify at that seq; browser and Node `canonical()` give identical bytes. **Opus review.**
**Accept:** `curl` with a signed sample from `tools/sign-sample.mjs` stores readings; all tests green.

## P3: Simulator + replay ★★★☆☆ (≈ 2 h)
**Skills:** none. **Model:** Sonnet.
- [ ] 3.1 `sim/model.ts`: batch curve generator: ambient daily cycle (Mumbai ~26–33 °C `[ASSUMED]`), core temperature from the grey-box heat model (rise → thermophilic plateau or not → cooling → curing), moisture drift down with spikes after sprays, mass loss over time, sensor noise.
- [ ] 3.2 `sim/faults.ts`: scenario flags: probe disconnect (−127), stuck moisture, offline 2 h, too wet, stalled (no heating), unexplained weight jump.
- [ ] 3.3 `sim/run.ts`: for each simulated unit, sign and POST to ingest at N× speed (default 60×: one simulated hour per real minute); obeys commands it receives (simulated stir/spray effects).
- [ ] 3.4 `sim/replay.ts`: replay `data/recorded/*.jsonl` through ingest under a `replay` unit, labelled.
- [ ] 3.5 Vercel cron (or local `pnpm sim`) to keep the 5 simulated units alive for the public link `[D-08: decide cron vs local]`.
**Accept:** 5 simulated units show data in the DB; each fault scenario produces its pattern.

## P4: Engine ★★★★★ (≈ 3–4 h)
**Skills:** none. **Model:** Sonnet; **Opus reviews 4.7**.
- [ ] 4.1 `calibrate.ts`: raw → % moisture (per-unit model), counts → grams, temperature offsets; tests.
- [ ] 4.2 `anomaly.ts`: all rules in SYSTEM-ARCHITECTURE §3.5 with suggested actions; tests per rule using sim fault scenarios.
- [ ] 4.3 `phase.ts`: smoothing + phase detector; tests on 4 synthetic curves (thermophilic, mesophilic-only, stalled, recovered after spray).
- [ ] 4.4 `maturity.ts`: grey-box progress, per-batch `k₂₀` nudge from mass loss, range from params percentiles, reasons, `Estimate` contract; `suggest_stage` only.
- [ ] 4.5 `moisture.ts` (formulas + caps) and `stir.ts` (interval by phase, "stir due"); tests including the formula derivations with worked numbers.
- [ ] 4.6 `tests/honesty.test.ts`: every engine output that is an estimate has `kind:"estimate"`, range, reasons, modelVersion.
- [ ] 4.7 **Opus review** of engine correctness and wording of reasons.
- [ ] 4.8 `ml/fit_greybox.py` + `ml/conformal.py` on simulated batches → update `maturity-v0.json`; write `ml/report.md` stating clearly "simulated data only" until real batches exist.
**Accept:** engine tests green; estimate on a simulated thermophilic batch reads sensibly ("curing, ready in X–Y days") with 3+ reasons.

## P5: Firmware + safety ★★★★☆ (parallel, hardware lead; ≈ 2–3 days incl. assembly)
**Skills:** none. **Model:** Sonnet (with the hardware lead at the bench).
- [ ] 5.1 Sensors: both DS18B20 by ROM code, moisture on GPIO34 (ADC1), HX711, INA219; serial print every 2 s. Sentinel handling.
- [ ] 5.2 Calibration runs per HARDWARE.md §5 → JSON files committed with photos.
- [ ] 5.3 Safety FSM (`safety.cpp`) exactly per VISION §6.2 diagram; caps from NVS config; **native unit tests** in `firmware/test/test_safety` (PlatformIO `native` env) for every interlock rule.
- [ ] 5.4 Actuators only through the safety gate; buzzer warning before stir; boot state all-off.
- [ ] 5.5 Comms: Wi-Fi (WiFiManager portal for setup), NTP, HMAC-signed POST, handle 401/409 (resend from `expected_seq`), parse commands, report `cmd_started/done/refused`.
- [ ] 5.6 Ring buffer in LittleFS (⭐ PR-04): append when offline, drain in order.
- [ ] 5.7 Interlock test sheet (HARDWARE.md §6) passed and filmed.
**Accept:** real unit appears live on the dashboard; interlock video recorded.

## P6: Live UI ★★★☆☆ (≈ 3 h)
**Skills:** `frontend-design` → `charles-design-laws` → build → `charles-unslop` → `charles-ux-animation`. **Model:** Sonnet.
- [ ] 6.1 App shell + role-aware nav (DESIGN-SYSTEM §3); "Simulated" / "Replay" badges are part of the unit name chip.
- [ ] 6.2 `/units/[id]`: live gauges (core, ambient, ΔT, moisture with band, weight), connectivity ("last reading 12 s ago"), faults, SSE.
- [ ] 6.3 **Fingerprint chart** component: the batch's temperature curve with phase bands, stir dots, spray drops, correction markers. Spike visx vs uPlot for 20 min first (D-09).
- [ ] 6.4 `/b/[code]` batch detail: fingerprint, events timeline, Estimate card (with the "Estimate" label and reasons), recommendations, stage control.
- [ ] 6.5 `/ops` (operator, phone-first): today's tasks (stir due, spray recommended, add dry leaves, inspect), one big action per task.
**Accept:** simulated batch fully readable. **Visual:** `/units/PWI-B`, `/b/<code>`, `/ops` desktop + mobile; unslop audit clean.

## P7: Control loop end to end ★★★★☆ (≈ 2–3 h)
**Model:** Sonnet.
- [ ] 7.1 `POST /api/units/[id]/commands` (role: operator/admin) → `commands` row; delivered on next ingest; expiry 10 min.
- [ ] 7.2 Recommendation → "Approve" in `/ops` → command; auto mode per unit profile (off by default).
- [ ] 7.3 Ack events update command status; refusals shown with reason ("Lid open", "Over daily cap").
- [ ] 7.4 Re-measure after settle → `corrections` with outcome; two non-improvements → Inspect alert.
- [ ] 7.5 Works identically for real (P5) and simulated units; test with sim.
**Accept:** on a simulated "too dry" batch: recommend → approve → spray → re-measure → "improved 38% → 53%" card. Then on the real unit with water.

## P8: Inspection, harvest, passport ★★★★☆ (≈ 3 h)
**Skills:** `charles-ux-animation` for the seal moment. **Model:** Sonnet.
- [ ] 8.1 Inspection form (checklist, photos, germination test fields with a helper that computes GI from counts and root lengths), pass/fail.
- [ ] 8.2 Stage transitions with guards (role + inspection); harvest records final weight from the load cell (or manual with "manual" flag).
- [ ] 8.3 `grade.ts` + grade badge with its evidence list.
- [ ] 8.4 `/p/[code]` public passport (DESIGN-SYSTEM §0 signature moment): the story, fingerprint, corrections, inspection, approval, head hash; **Verify** recomputes in the browser and shows a pass seal or the exact broken event.
- [ ] 8.5 QR (SVG) + printable bag label PDF (`tools/print-label.mjs` or route).
- [ ] 8.6 `tools/tamper.mjs` / `untamper.mjs` for the demo; Playwright test: tamper → Verify shows break at that seq.
**Accept:** scan QR on a phone → passport loads < 2 s on 4G → Verify passes; tamper demo works.

## P9: Inventory + marketplace ★★★☆☆ (≈ 2–3 h)
**Model:** Sonnet.
- [ ] 9.1 Packaging: split harvested kg into bags (codes `…-B01`), inventory moves.
- [ ] 9.2 Listings from grade A/B batches; `/market` for buyers (filters: distance, grade, qty).
- [ ] 9.3 `match.ts` + "Suggested buyers" panel for the society admin with reasons; `price.ts` band labelled "Indicative".
- [ ] 9.4 Orders flow + internal reuse; stock never goes negative (DB check + test).
**Accept:** buyer orders 20 kg; stock and passport both show it.

## P10: Dashboard, fleet, impact, compliance ★★★☆☆ (≈ 3 h)
**Skills:** `dataviz`. **Model:** Sonnet.
- [ ] 10.1 `/s/[society]` overview: every PS dashboard item (FR-30) in one screen, no stat banner, each number next to what it measures.
- [ ] 10.2 `/fleet` (platform admin): map (static SVG of Mumbai wards or Leaflet), health table (last seen, faults, correction success), simulated badges.
- [ ] 10.3 Impact page: measured totals linked to passports; CO₂e estimate (⭐) with method note and source links.
- [ ] 10.4 Compliance PDF + CSV for a period (⭐ PR-17) with "format to be matched to CPCB portal" note.
**Accept:** totals reconcile with passports (test).

## P11: AI extras ⭐ ★★☆☆☆ (≈ 2 h)
**Skills:** `claude-api` if the provider is Claude (Q-10). **Model:** Sonnet.
- [ ] 11.1 `llm/client.ts` with `live | fixture | record`; fixture key = sha1(model + system + input).
- [ ] 11.2 Intake photo check (zod-validated findings) + UI on `/ops`.
- [ ] 11.3 Copilot drawer on `/b/[code]` with tools + numeric verifier; 3 suggested questions; record fixtures for the demo batch.
- [ ] 11.4 Hindi/Marathi reason strings for the operator screen (templates, not LLM).
**Accept:** fixture mode works offline; live mode only with `DEMO_PASSCODE`.

## P12: Polish, deploy, demo prep ★☆☆☆☆ (≈ 2 h)
**Skills:** `charles-unslop` → `charles-polish` → `impeccable detect` → `hallmark` only for a second opinion.
- [ ] 12.1 Fix every audit finding; empty, loading and error states; reduced-motion path.
- [ ] 12.2 A11y pass (contrast both themes, focus, labels, touch targets on `/ops`).
- [ ] 12.3 Vercel deploy; env set; rate limits on device and public routes; smoke test in incognito on a phone.
- [ ] 12.4 Screenshots for the deck (`docs/screens/deck/`), screen recording for the video (`01-BUSINESS/VIDEO-SCRIPT.md`).
- [ ] 12.5 Update `00-START-HERE.md`, `CURRENT-STATE.md`, `CHANGELOG.md`, README status; `graft build .`
**Accept:** public link works on a phone; demo script runs end to end twice without help.
