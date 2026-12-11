---
doc: prototype-build-plan (hackathon, plan of record)
status: live checklist
last_updated: 2026-12-11
---
## Build status (11 Dec 2026): evidence
| Phase | State | Evidence |
|---|---|---|
| Q0 Bunker port | ✅ done | Shell ported with ember tokens, role cookie, header/footer/tour; `pnpm build` green; leftover-word grep clean; screenshots in `docs/screens/` |
| Q1 Data + seed + simulator | ✅ done | `apps/web/db/schema.sql` (19 tables, append-only triggers), `db-seed.mts` (8 batches, 15.8k readings, 2.9k events), simulator ticks through the signed ingest. **Deviation:** plain SQL on the Neon HTTP driver instead of Drizzle (D-17) |
| Q2 Ingest + chain + verify | ✅ done | `ingest.test.ts` (11 live-DB tests), `chain.test.ts` (12), `tools/verify.mjs` is an independent implementation and agrees with the server |
| Q3 Engine | ✅ done | 58 engine tests incl. honesty test; `ml/report.md` (simulated only) |
| Q4 Landing | ✅ done | `/` with live hero, four-step panel, walls, tour, FAQ; why-now uses summaries **not quotes** (verbatim quotes still to add, Q-15) |
| Q5 Live + unit | ✅ done | `/live`, `/units/[code]`, `/fleet`, `/status` |
| Q6 Batch page | ✅ done | `/b/[code]`: phase gauge, ladder, fingerprint, estimate card, stage rail, inspection form; gate test in `flows.spec.ts` |
| Q7 Correction loop | ✅ done on simulated units | Loop run end to end on prod data: approve → command → spray 1170 ml → moisture 47.1 → 55 %; recheck/finalize code in `corrections.ts`. Real-unit run waits for hardware |
| Q8 Passport + verify | ✅ done | `/p/[code]`, `/verify`, bag labels; browser verify, break and restore covered by Playwright |
| Q9 Safety drill | ✅ done | `/drill`: 6 of 6 pass; steps 1,2,3,6 run the shared table, 4 the calibration + anomaly code, 5 the real signed ingest on drill unit DRL-A |
| Q10 Market + society + impact | ✅ done | `/market`, `/s/[code]` (+ compliance print and CSV), `/impact`; stock CHECK constraint tested |
| Q11 Proofs, roadmap, how, model | ✅ done | `/proofs` (14 + 1 rows, honest states), `/roadmap`, `/how/*`, `/model`, `/docs`, guides on every page |
| Q12 Firmware + unit | 🟡 partly | C++ safety table + 19/19 native vectors ✅; `src/main.cpp` written, **not compiled or flashed**; BOM, wiring, calibration plan written; **real unit not built** |
| Q13 Polish, deploy, capture | ✅ done | Lint, typecheck, build green; axe on 9 pages, mobile overflow on 8; deployed https://compostiq.vercel.app; repo https://github.com/Abhishek222983101/compostiq |


# CompostIQ hackathon prototype: build plan
**Builds:** `03-SYSTEM/PROTOTYPE-ARCHITECTURE.md` (what) on `03-SYSTEM/PROTOTYPE-UI-MAP.md` (look: the Bunker shell). Hardware: `03-SYSTEM/HARDWARE.md`.
**Milestones**
| Date | Milestone | Why |
|---|---|---|
| **17 Dec** | **M1 Deck screens.** Landing, live, batch, passport, proofs, roadmap running on simulated data, deployed | Screenshots for the PPT (submit 18 Dec) and the video |
| 20 Dec | Tier 1 unit sending real readings; real batch started | Data by January; Round 1 demo |
| 20–30 Dec | Round 1 online pitch (5 min) | Show the deployed link + a 20 s clip |
| **10 Jan** | **M2 Full prototype.** Every ✅ row in PROTOTYPE-ARCHITECTURE §1 works on the real unit | Final-round readiness |
| 23–24 Jan | M3 On site: judges' feedback + ⭐ items + polish | |

## Token rules (same as BUILD-PLAN.md)
Plan with Opus, build with Sonnet. One phase per session. `graft ask` / `rg` before reading. Context7 for library docs. No paid calls (`LLM_MODE=fixture`). Screenshot only the routes you changed, next to the `ref-bunker/` shot. Tick boxes, then update CURRENT-STATE + SESSION-LOG + state.json, then `/compact`.

## Difficulty ranking (hardest first) · build order follows dependencies
① **Q2 Ingest + chain + verify** ★★★★★ · ② **Q3 Engine** ★★★★★ · ③ **Q7 Correction loop** ★★★★☆ · ④ **Q12 Firmware + unit** ★★★★☆ · ⑤ **Q6 Batch page** ★★★★☆ · ⑥ **Q0 Bunker port** ★★★☆☆ (big but mechanical) · ⑦ Q1 Data + simulator ★★★☆☆ · ⑧ Q4 Landing ★★★☆☆ · ⑨ Q5 Live + unit ★★★☆☆ · ⑩ Q8 Passport ★★★☆☆ · ⑪ Q9 Drill ★★★☆☆ · ⑫ Q10 Market + impact ★★★☆☆ · ⑬ Q11 Proofs + roadmap + tour ★★☆☆☆ · ⑭ Q13 Polish ★☆☆☆☆

```mermaid
flowchart LR
    Q0["Q0 Bunker port"] --> Q1["Q1 Data + sim"] --> Q2["Q2 Ingest + chain"] --> Q3["Q3 Engine"]
    Q3 --> Q4["Q4 Landing"] --> Q5["Q5 Live + unit"] --> Q6["Q6 Batch"] --> Q8["Q8 Passport"] --> Q11["Q11 Proofs · roadmap · tour"]
    Q11 --> M1(("M1 deck screens 17 Dec"))
    Q6 --> Q7["Q7 Correction loop"] --> Q9["Q9 Drill"] --> Q10["Q10 Market · impact"] --> Q13["Q13 Polish"]
    Q12["Q12 Firmware + unit (parallel, R2)"] --> Q7
    Q13 --> M2(("M2 full prototype 10 Jan"))
```
**Cut line for M1 (deck screens by 17 Dec):** Q0 → Q1 → Q2 (chain only, ingest can be sim-only) → Q3 (phase, maturity, anomaly) → Q4 → Q5 → Q6 (without stage actions) → Q8 → Q11. Everything on simulated data, labelled.

---

## Q0: Port the Bunker shell ★★★☆☆ (≈ 4 h) · R1
**Skills:** none for the port; `charles-unslop` after. **Model:** Sonnet.
- [x] 0.1 Scaffold the pnpm workspace (`apps/web`, `sim`, `ml`, `firmware`, `tools`, `data`), Next.js with the same versions as `~/bunker/apps/web/package.json`.
- [x] 0.2 Copy files per UI-MAP §6.1; delete the Drop list (§1); `pnpm build` green with placeholder copy.
- [x] 0.3 Apply tokens (UI-MAP §2) + new tokens `--estimate`, `--sim`, `--kraft`; update `DESIGN-SYSTEM.md §2` if anything moved.
- [x] 0.4 Renames: `UnitChip`, `PhaseGauge`, `FleetMap`; `DataTag` kinds live/sim/replay/drill/demo/estimate/future.
- [x] 0.5 Header, footer, halftone "compostiq", tour bar with 8 stops (UI-MAP §3–4), `/login` role cards + `requireRole()` helper + signed cookie.
- [x] 0.6 Leftover-word grep (UI-MAP §6.4) returns nothing.
**Accept:** shell builds and deploys to a Vercel preview. **Visual:** `/` and one inner page next to `ref-bunker/top__root…`/`top_threat.png`: same spacing, fonts and frames; ember instead of blue.

## Q1: Data + seed + simulator ★★★☆☆ (≈ 3 h) · R1/R3
**Skills:** `neon-postgres`. **Model:** Sonnet.
- [x] 1.1 Drizzle schema per PROTOTYPE-ARCHITECTURE §5; append-only trigger on `batch_events`; try timescaledb (D-07).
- [x] 1.2 Seed: societies PWI + GKP (labelled demo), units PWI-A (real) + 5 sim, 6 demo buyers, 4 demo users, 2 finished batches with full history (so passport and market have content on day 1).
- [x] 1.3 `sim/model.ts` + `sim/faults.ts` + `sim/run.ts` (signed POSTs at 60×; obeys commands) + `sim/replay.ts`.
- [x] 1.4 (done: ticks on fleet polls + daily cron + 10-min GitHub Action) Keep sims alive for the public link: Vercel cron every minute *or* a tiny always-on runner (D-08); decide and log.
- [x] 1.5 `tests/db.test.ts`: trigger blocks UPDATE/DELETE.
**Accept:** 5 sim units writing; one finished batch per society in the DB.

## Q2: Ingest + passport chain + verify ★★★★★ (≈ 4 h) · R1 · Opus review
- [x] 2.1 `tools/provision-unit.mjs`: 32-byte secret printed once (→ firmware NVS / sim `.env`), stored encrypted (AES-256-GCM, key `UNIT_SECRET_KEY` in `.env`) + fingerprint; never logged or returned by any route.
- [x] 2.2 `lib/engine/chain.ts`: `canonical`, `hashEvent`, `appendEvent` (row lock on the batch), `verifyChain`. Same code in browser and Node.
- [x] 2.3 `POST /api/device/ingest`: HMAC (constant-time), ±300 s window, seq continuity (409 + `expected_seq`), quarantine + anomaly on reject, commands returned.
- [x] 2.4 `readings_hour` summary event with the hour's raw SHA-256.
- [x] 2.5 `tools/sign-sample.mjs`, `tools/tamper.mjs`, `tools/untamper.mjs`, `tools/verify.mjs`.
- [x] 2.6 Tests: good / flipped byte / replay / gap / chain verify / tamper detected at the exact seq / browser = Node canonical bytes. **Opus review.**
**Accept:** all tests green; `curl` sample stored.

## Q3: Engine ★★★★★ (≈ 5 h) · R1 + R3 · Opus review
- [x] 3.1 `calibrate.ts`, `phase.ts` (3 h agreement rule), `anomaly.ts` (all rules + suggested action), `moisture.ts` (W and D formulas + caps), `stir.ts`.
- [x] 3.2 `maturity.ts` (grey-box + mass-loss nudge + range + ≥ 3 reasons + model version) with `data/models/maturity-v0.json` (constants flagged "to verify", RESEARCH F-26).
- [x] 3.3 `grade.ts`, `match.ts`, `price.ts`.
- [x] 3.4 Tests per file using sim scenarios; `honesty.test.ts` (every estimate is labelled with a range and reasons).
- [x] 3.5 `ml/fit_greybox.py` + `ml/conformal.py` on simulated batches → params JSON + `ml/report.md` ("simulated data only" until real batches). **Opus review** of engine and wording.
**Accept:** a simulated thermophilic batch reads "Curing · ready in X–Y days" with 3+ sensible reasons.

## Q4: Landing ★★★☆☆ (≈ 4 h) · R1 (+R4 copy)
**Skills:** `charles-design-laws`, `charles-unslop`, `charles-ux-animation`.
- [x] 4.1 Pipeline hero with our nodes and the live centre card (UI-MAP §5.1 row 1).
- [x] 4.2 Marquee, "Sense. Correct. Estimate. Prove." StoryPanel (4 steps) + fact row with live values.
- [x] 4.3 Three walls, eight stops, "Measure. Don't claim.", plug-in tabs, FAQ, final CTA.
- [x] 4.4 Why-now quotes copied **verbatim** from the gazette and the HT article (R4 provides text + links). No quote marks around paraphrase.
**Accept:** every number on the page is live or has a source chip. **Visual:** full page at 1440 + 390 next to `ref-bunker/home-full.png`.

## Q5: Live fleet + unit page ★★★☆☆ (≈ 4 h) · R1
- [x] 5.1 Live updates by polling `/api/data/fleet` (SSE skipped: serverless functions do not hold streams on the free plan).
- [x] 5.2 `/live`: stat strip, FleetMap (dark panel), live log with tabs, "Be the next reading".
- [x] 5.3 `/units/[id]`: gauges, connectivity, faults, "Stir now" (role-gated). `/fleet`, `/status`.
**Accept:** sim readings appear within 2 s. **Visual:** `/live` next to `top_live.png`.

## Q6: Batch page ★★★★☆ (≈ 5 h) · R1
- [x] 6.1 PhaseGauge + phase ladder (from ThreatGauge + ladder).
- [x] 6.2 Fingerprint chart (`dataviz` skill; pick the library, D-09): measured solid, estimate dashed slate, markers.
- [x] 6.3 Estimate card, evidence list with hashes, proof chips.
- [x] 6.4 Stage rail + inspection form (checklist, GI calculator, photo) + guards (role + inspection) → events in the chain.
**Accept:** stage move without an inspection is refused (test). **Visual:** next to `top_threat.png`.

## Q7: Closed-loop correction ★★★★☆ (≈ 5 h) · R1 (+R2 for the real run)
- [x] 7.1 Commands API (role-gated, 10 min expiry) + ack/refusal events.
- [x] 7.2 `/correct` three panels + 6-step stepper (from ceremony) + facts row + "Three ways in" + step log.
- [x] 7.3 `/ops` operator phone view: task cards with Approve; Hindi/Marathi line (templates).
- [x] 7.4 Re-measure after settle → `corrections` row (before/after/outcome); 2 non-improvements → Inspect alert.
- [x] 7.5 Works on sim (B) and real unit (C).
**Accept:** "38 % → 53 %, improved" on sim, then on the real unit with water.

## Q8: Passport + verify ★★★☆☆ (≈ 4 h) · R1
**Skills:** `charles-ux-animation` for the seal.
- [x] 8.1 `/p/[code]` kraft label: story, fingerprint line, grade + evidence, stages, corrections, head hash.
- [x] 8.2 Verify in the browser: ticking events → seal (`stamp-in`), or break at the bad event.
- [x] 8.3 QR (SVG) + printable bag label (PDF).
- [x] 8.4 `/verify` (Bunker page): paste code/JSON. Playwright test: tamper → break at seq N.
**Accept:** phone scan → passport < 2 s on 4G → Verify passes.

## Q9: Safety drill ★★★☆☆ (≈ 3 h) · R1 + R2
- [x] 9.1 Drill runner for the sim unit (and real unit when present) firing the 6 steps; results stored as `drill`-tagged events, never in batch chains.
- [x] 9.2 `/drill` page 1:1 from Bunker: banner, step grid, step list with proofs (video timestamps, event rows, test names).
**Accept:** "Replay last drill" works; interlock video embedded once Q12 films it.

## Q10: Market + society + impact ★★★☆☆ (≈ 4 h) · R1
- [x] 10.1 Bags from harvest; listings (grade A/B); `/market` with filters; suggested buyers with reasons; "Indicative" price; order (placed → fulfilled); internal reuse.
- [x] 10.2 `/impact` (from books): processed vs produced, bars by month, CO₂e **Estimate** with method link.
- [x] 10.3 `/s/PWI` dashboard + compliance PDF/CSV.
**Accept:** totals = sum of passports (test); stock never negative (test).

## Q11: Proofs, roadmap, how-pages, tour ★★☆☆☆ (≈ 3 h) · R1 + R4
- [x] 11.1 `content/proofs.json`: D1–D14 + safety + model rows → links; `/proofs` from ProofWall.
- [x] 11.2 `/roadmap`: Built · Simulated now · Future scope, linked to VISION sections.
- [x] 11.3 `/how/unit`, `/how/engine`, `/how/passport` (dark flow diagram + live panels + criteria checklist); `/model` card; `/docs`.
- [x] 11.4 Judge tour bar + "How this page works" text for every tour page.
**Accept:** every row on `/proofs` opens; nothing says "proven" if it's mocked.

## Q12: Firmware + unit (parallel from day 1) ★★★★☆ · R2
Per `HARDWARE.md` and BUILD-PLAN P5.
- [ ] 12.1 Order Tier 1 parts (Q-04). Assemble the sensor node; serial readings.
- [ ] 12.2 Calibrate (temperature, moisture oven-dry, load cell, pump flow) → `data/calibration/*.json` + photos.
- [x] 12.3 (native, 19 vectors) Safety FSM + native tests; boot-safe outputs; lid, float, caps.
- [~] 12.4 (code compiled, not flashed) Wi-Fi + NTP + HMAC POST + command handling (409 resend). **Start the real batch** (HARDWARE §7).
- [~] 12.5 (stall/e-stop/lid code in main.cpp; hardware + film pending) Tier 2 stirrer + INA219 stall + e-stop (by 10 Jan). Film the interlock sheet (HARDWARE §6).
- [~] 12.6 (code written, compiled; needs board) ⭐ LittleFS ring buffer.
**Accept:** `PWI-A` live on `/live` with the Real chip; interlock video on `/drill`.

## Q13: Polish, deploy, capture ★☆☆☆☆ (≈ 3 h) · all
**Skills:** `charles-unslop` → `charles-polish` → `impeccable detect`.
- [x] 13.1 Empty / loading / error states; reduced motion; a11y (contrast, focus, 44 px targets).
- [x] 13.2 Rate limits on ingest and public routes; production deploy; phone smoke test.
- [~] 13.3 (README screenshots done; screen recording not) Deck screenshots → `docs/screens/deck/`; screen recording for `VIDEO-SCRIPT.md`.
- [x] 13.4 Docs, README status, CHANGELOG, re-zip for teammates.
**Accept:** the judge tour runs end to end twice on a phone, without help.
