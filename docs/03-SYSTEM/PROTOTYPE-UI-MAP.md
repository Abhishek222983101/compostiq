---
doc: prototype-ui-map
status: planned
last_updated: 2026-12-11
---

# CompostIQ prototype UI: built on the Bunker shell
**Source:** `~/bunker/apps/web` (owner's own repo, MIT), live at https://bunker-delta-two.vercel.app. Reference screenshots taken 11 Dec are in `03-SYSTEM/ref-bunker/` (`home-full.png`, `pg_<route>.png`, `top_<route>.png`).
**Rule:** keep Bunker's structure, rhythm, components and motion. Replace every word, number, icon and route with CompostIQ's (D-12). Port the real components; don't redraw them from screenshots. Compare side by side at 1440 and 390 before calling a page done.

## 1. What we keep from Bunker (the "premium" feel)
| Element | Bunker file | Keep as is | Change |
|---|---|---|---|
| Fonts: Instrument Serif display, Allo sans (variable, ROND 12), IBM Plex Mono | `app/layout.tsx`, `app/fonts/AlloVariable.woff2` | ✅ | — |
| Neutral light base, hairlines, corner-bracket frames, dotted grid backgrounds | `globals.css`, `components/ui/CornerFrame.tsx`, `DotGrid.tsx`, `landing/Frame.tsx` | ✅ | — |
| Section rhythm `.sec-pad`, headline scale `.h-xl` / `.h-lg`, `.lead`, Reveal on scroll | `globals.css`, `landing/Reveal.tsx` | ✅ | — |
| Kit: `PageHeader`, `Section`, `Panel`, `Stat`, `ProofChip`, `DataTag`, `Hash`, `CopyButton`, `CodeBlock`, `Tabs`, `EmptyState`, `ErrorState`, `Skeleton` | `components/kit/index.tsx` | ✅ | `DataTag` kinds → §9 of PROTOTYPE-ARCHITECTURE |
| Header with nav, live chip and primary CTA | `site/SiteHeader.tsx`, `site/ThreatChip.tsx` | structure | Chip → `UnitChip` (§3) |
| Footer with columns + halftone wordmark | `site/SiteFooter.tsx`, `site/HalftoneWordmark.tsx` | structure | Wordmark text "compostiq" |
| Judge tour bar + "How this page works" guide | `guide/TourBar.tsx`, `guide/PageGuide.tsx` | ✅ | Our 8 stops (§4) |
| Pipeline hero (sources → card → destinations, animated wires) | `landing/PipelineHero.tsx` + `pipeline-hero.tsx` | engine | Nodes and card content (§5.1) |
| 4-step StoryPanel with tabs + Replay | `landing/StoryPanel.tsx` | engine | Our 4 steps (§5.3) |
| Threat gauge + level ladder | `threat/ThreatGauge.tsx`, `ThreatClient.tsx` | engine | Becomes the **phase gauge + phase ladder** |
| Live economy map (dark panel, nodes, flying coins) | `live/EconomyMap.tsx`, `LiveClient.tsx` | engine | Becomes the **live fleet map** (kg flowing, not coins) |
| Drill page (banner, step grid, step list with proofs) | `drill/DrillClient.tsx`, `drill.css` | ✅ | Our safety drill |
| Ceremony (laptop · phone · chain panels, stepper, phone mock) | `ceremony/*` | engine | Becomes **closed-loop correction** (sensor · operator phone · unit) |
| Proof wall (big ratio, per-track cards, filters, rows) | `proofs/ProofWall.tsx` | ✅ | PS02 rows (§5.10) |
| Verify page (paste box, Verify, terminal note) | `verify/VerifyClient.tsx` | ✅ | Passport chain verify |
| Status page (big state banner, two lists) | `status/StatusClient.tsx` | ✅ | Units + services |
| Books (P&L, bars, cards) | `books/BooksClient.tsx` | engine | Becomes **impact** |
| Sponsor pages (dark flow diagram, live panels, criteria checklist) | `sponsors/*` | engine | Becomes **/how/unit, /how/engine, /how/passport** |
| Docs shell (markdown, API reference) | `docs/*` | ✅ | Our docs |

**Drop:** Hedera/ENS/Bloxchain/x402 specifics, `/key`, `/agents`, MCP/llms.txt endpoints, wallet code, `@noble/post-quantum`, bc-ur, all `packages/hedera` imports.

## 2. Tokens (re-token, don't restyle)
Same token names as Bunker `globals.css`; only these values change:
| Token | Bunker | CompostIQ | Why |
|---|---|---|---|
| `--brand` / `--signal` | `#1d3cff` | **`#C2410C`** (ember, compost heat) | Our identity; white text on it ≈ 5.2:1 |
| `--brand-hover` | `#1630d6` | `#9A3412` | |
| `--brand-soft` | blue 6% | `rgb(194 65 12 / 0.06)` | |
| `--stamp` | `#1f47b8` | `#7C2D12` | Passport seal ink |
| `--warn` | `#92560a` | `#8A6A00` (ochre) | Keep it apart from the ember brand |
| new `--estimate` | — | `#3F5A86` (slate) | Dashed estimate lines and the "Estimate" tag |
| new `--sim` | — | `#71717A` | "Simulated" chip |
| new `--kraft` | — | `#EFE6D6` | Only on the passport label (signature moment) |
| `--lvl-0..3` | good / signal / warn / risk | phase colours: mesophilic `--warn`, thermophilic `--brand`, cooling `--estimate`, curing/ready `--good` | |
Everything else stays: radius 10, the easing, the motion keyframes, focus ring = `--signal`. Swapping back to Bunker blue later means changing two tokens (D-13). `DESIGN-SYSTEM.md §2` is updated to match.

## 3. Global chrome
- **Header nav:** Live · How it works ▾ (Unit, Engine, Passport) · Batch · Correct · Drill · Proofs · More ▾ (Market, Impact, Fleet, Status, Model, Roadmap, Docs)
- **Header chip** (replaces the threat chip): `● PWI-A · 58 °C · Thermophilic` from the real unit; amber when stale; reads "Simulated" if the real unit is off.
- **Primary CTA:** "Start the judge tour →"
- **Role pill** (app pages only): "Operator ▾" switcher.
- **Footer columns:** Product (Live fleet, Batch, Market, Impact) · Prove it (Proofs, Verify a passport, Safety drill, Status, Roadmap) · Build (Unit + wiring, Engine + model, API, Repo) · Event (QUASAR 5.0 · PS02 · VPPCOE). Bottom line: "Prototype for QUASAR 5.0, PS02 Waste Management. Simulated units are labelled." Halftone "compostiq".

## 4. Judge tour (8 stops, ~3 minutes)
1. **Live** `/live`: the unit and fleet right now
2. **Batch** `/b/PWI-A-0042`: phase gauge, fingerprint, estimate
3. **Correct** `/correct`: too dry → approve on phone → spray → re-check
4. **Drill** `/drill`: lid opens, motor stops; unsafe commands refused
5. **Passport** `/p/PWI-A-0042`: scan, verify, seal
6. **Market** `/market`: grade, buyers, order
7. **Impact** `/s/PWI`: compliance pack
8. **Proofs** `/proofs`: every PS line, a link

## 5. Pages
Each row: the Bunker page it comes from → what it becomes → sections → data → labels.

### 5.1 `/` landing (from Bunker `/`, same section order)
| # | Bunker section | CompostIQ section | Content |
|---|---|---|---|
| 1 | PipelineHero | **Hero** | H1 (`.h-xl`): "Every kilo of a society's wet waste, weighed, composted and proven." Lead: "CompostIQ is a smart compost unit and platform. It senses, corrects itself safely, estimates maturity honestly and gives every batch a passport anyone can verify." CTAs: **Start the judge tour** · **Verify a passport**. Left nodes (sources): Core temp (DS18B20) · Moisture · Weight (load cell) · Lid + tank · Operator. Pill "Sense". Centre card: prompt "Is **batch PWI-A-0042** ready to harvest?" with rows from live data (`● Core 58.1 °C · thermophilic`, `● Moisture 53 % · in band`, `◌ Estimate 9–14 days`). Pill "Act". Right nodes: Stir · Spray · Alert · Passport QR |
| 2 | UsedMarquee "What we actually use" | same | ESP32 · DS18B20 · HX711 · INA219 · PlatformIO · Next.js · Neon Postgres · TimescaleDB · SHA-256 hash chain · HMAC-SHA256 · Python · conformal intervals · SWM Rules 2026 · FCO 1985 |
| 3 | LandingHero "How it works · ten seconds" + StoryPanel | same | H2: "Sense. Correct. Estimate. Prove." StoryPanel steps (§5.3). Fact row (4 cols with `DataTag`): **Senses** "58.1 °C core, 53 % moisture, read 12 s ago" · **Corrects** "14 corrections, 12 improved on re-check" · **Estimates** "Ready in 9–14 days, never a single number" · **Proves** "N passports, every one verifiable in your browser" |
| 4 | "Built on three sponsors" (3 cards) | **"Three load-bearing walls"**: "Remove any one and the proof stops holding." | Cards: **The Unit** ("Where the waste is", mini panel: lid / tank / caps rows ok·ok·refused, chips → `/drill`, `/units/PWI-A`, CTA "See how the unit works") · **The Engine** ("What it means", mini: phase + estimate range + 3 reasons, CTA "See how the engine thinks") · **The Passport** ("Why anyone should believe it", mini: 3 events with hashes chaining, CTA "See how the passport works") |
| 5 | JudgePath "Seven stops, one story" | "Eight stops, one batch." | §4 stops as cards; "About three minutes. Every step opens a real page." |
| 6 | WhyNow "Two statements, three days apart" | "**One rule, 4,860 societies.**" | Two quote cards: SWM Rules 2026 (MoEFCC, in force 1 Apr 2026) and the BMC notice (HT, 22 May 2026). **Quote text must be copied verbatim from the source at build time; no paraphrase in quote marks.** Line under: "The law asks for processing and returns. Nobody gives societies the proof. CompostIQ does." |
| 7 | OneRule "Pull the alarm. Never pick the exit." | "**Measure. Don't claim.**" | 3 columns: **1 · the unit** ✓ weighs every intake ✓ signs every reading ✓ refuses unsafe commands → **centre panel "the passport"** ■ every event chained ■ estimates labelled ■ simulated data marked → **3 · the human** ✓ approves the spray ✓ inspects ✓ approves the harvest ✗ can't edit history. Chips: "Tamper demo", "Interlock video", "Honesty test" |
| 8 | ForAgents (code tabs) | "**Plug any compost machine in.**" (vision, labelled future where so) | Tabs: `curl` (signed ingest sample) · `passport API` (`GET /api/p/<code>`) · `CSV export`. Steps: 1 Send signed readings · 2 We run the engine · 3 Every batch gets a passport. Note "Other vendors' machines: future scope" |
| 9 | FAQ "Straight answers." | same | Is the sensor data real? · How do you know moisture is right? · Why a range, not 81 %? · Small bins don't get hot. Now what? · What stops fake data? · Is this blockchain? · What's built vs future? (→ /roadmap) |
| 10 | FinalCta dark panel "Is the account you are about to pay exposed?" | "**Is this compost really finished?**" | "Type a batch code or scan the bag. You get its whole story in a second." Input `PWI-A-0042` + "Open the passport". Try chips: `PWI-A-0042` · `GKP-C-0017 (simulated)` · `a tampered batch` |
| 11 | Footer | §3 | |

### 5.2 `/live` (from `/live`)
PageHeader eyebrow "Live · 1 real unit · 5 simulated". H1 "Two societies composting, right now." Lead "Ember is the real unit. Grey are simulated, and labelled. Every reading is signed." Buttons: "Open the real unit" · "Open the fleet".
- **Stat strip (4):** Wet waste in today (kg) · Active batches · Corrections today (improved/total) · Open alerts.
- **Fleet map (dark panel, ex-EconomyMap):** left column = societies (PWI Powai, GKP Ghatkopar); centre = units (PWI-A real, others sim) with phase + core temp; right = destinations (Passport, Market, Compliance). Moving dots = readings arriving (not coins). Legend: Ember real · Grey simulated · Red fault. Footer line: "polling every 10 s".
- **Live log (ex-payments log):** readings / commands / corrections / anomalies, with tabs, each row: unit → event, value, time, `DataTag`.
- **Right panel (ex-"Be the next coin"):** "Be the next reading." How to send a signed reading with the sample tool.

### 5.3 StoryPanel steps (landing + `/how`)
1 **Sense**: cards "the bin" (peels in, weight jumps) → "the unit" (signs) → "the server" (verifies, stores).
2 **Correct**: "moisture 38 %" → "operator approves 1.1 L" (phone) → "re-check 53 %".
3 **Estimate**: "temperature curve" → "engine" → "Ready in 9–14 days + 3 reasons".
4 **Prove**: "bag QR" → "phone scan" → "seal: chain intact".

### 5.4 `/b/[code]` batch (from `/threat`)
H1 "Batch PWI-A-0042: where it is and why." Lead "One phase, from real temperature. The estimate is a range, with its reasons."
- **Phase gauge panel** (ex-ThreatGauge): segments Mesophilic · Thermophilic · Cooling · Curing; needle at current; big label "Thermophilic"; under it: Core · ΔT vs ambient · Day N. `DataTag live`.
- Proof chips: "Passport", "Readings (CSV)", "Model card".
- **Phase ladder** (ex-level ladder): 4 cards + "Ready": what each phase means and what the unit does in it (stir interval, moisture band); the current one is lit with "now".
- **Fingerprint chart:** core (ember solid), ambient (muted), phase bands, stir dots, spray drops, correction markers, **dashed slate continuation to the ready range**.
- **Estimate card:** "Estimate · Ready in 9–14 days", reasons, model version, "Harvest needs an inspection".
- **Stage rail + actions** (role-gated): Active → Curing → Ready → Harvested; inspection form (checklist, germination calculator, photo).
- **Evidence list** (ex-"Evidence" rows on threat): last 10 events with hashes.

### 5.5 `/correct` closed loop (from `/ceremony`)
H1 "Too dry? The bin asks. A person says yes." Lead "The unit measures, the engine does the maths, the operator approves on their phone, the unit sprays and checks again."
- **Three panels** (ex laptop · phone · chain): **Unit** (moisture gauge 38 % → band) · **Operator phone** (PhoneMock: task card "Spray 1.1 L? formula ▸" with Approve) · **Result** (before → after, outcome). Stepper below with 6 steps: Measure → Recommend → Approve → Interlock check → Spray + stir → Re-measure. "Playing" toggle.
- **Facts row (4, ex ceremony stats):** Last correction (38 → 53 %) · Formula (`W = M(t−m)/(1−t)`) · Caps (1.5 L/cycle, 3 L/day) · Success rate on re-check.
- **"Three ways in" (ex-ceremony A/B/C):** A **Watch it** (recorded real run) · B **Try it with the simulator** (virtual phone in this tab, sim unit, labelled) · C **Run it for real** (operator role, real unit; owner only).
- **Step-by-step log** (ex "The real run"): timestamped lines from the last real correction.

### 5.6 `/drill` safety (from `/drill`, nearly 1:1)
H1 "Someone opens the lid mid-stir." Lead "A labelled safety drill. Each step shows what was tried, what the unit did, and the proof. Nothing here mixes with real batch data."
- **DRILL banner** (amber, as Bunker).
- **Step grid (6 tiles):** 1 Lid opens → motor stops · 2 Spray 5 L → refused (cap) · 3 Tank empty → refused · 4 Probe unplugged → sentinel caught · 5 Wi-Fi drops → buffered, no gap (⭐) · 6 Power cut → boots with all outputs off.
- **Step list with proofs** (video timestamp, event row, test name). Replay last drill.

### 5.7 `/p/[code]` passport + `/verify` (from `/verify` + the ceremony stats card)
- `/p/[code]`: the **one kraft moment**. A kraft label with the batch code, fingerprint line, grade, weights, stages with dates, correction outcomes, inspection, head hash. **Verify** recomputes in the browser, events tick down, the ember seal stamps in (Bunker's `stamp-in` keyframe). If tampered, the line breaks at the bad event. QR + "print bag label".
- `/verify`: Bunker page 1:1. "Verify a CompostIQ passport in your browser". Paste a batch code or passport JSON → Verify. Note: "The same check runs in a terminal: `node tools/verify.mjs <code>`."

### 5.8 `/market` (new, built from Bunker kit: `Panel`, records table, `Tabs`)
H1 "Finished compost, with its proof attached." Filters (grade, distance, kg). Listing rows: bag code, grade badge + evidence, kg, "Indicative ₹…–…/kg", passport link. Society-admin view: "Suggested buyers" with reasons. Buyers labelled "Demo data".

### 5.9 `/s/[society]` + `/impact` (from `/books`)
- `/impact` H1 "What the society composted, and what it made." Big panel (ex-P&L): **Wet waste processed (kg)** and **Compost produced (kg)**, bars by month; cards: diverted from landfill · compost sold / reused · CO₂e (**Estimate**, method link).
- `/s/PWI`: dashboard per PS list (every FR-30 item), "Download compliance pack (PDF/CSV)", "Format to be matched to the CPCB portal" note.

### 5.10 `/proofs` (from `/proofs`, 1:1)
H1 "Every PS line opens to something real." Big ratio "N / 14 demands with a proof that opens" + sub-cards per area (Unit, Engine, Passport, Market, Compliance). Filters: area, status (Proven · In the video · Future). Rows: D1…D14 + safety + model rows → link.

### 5.11 `/roadmap` (new; ex "Honest limits")
H1 "Built today. Next. Later." Three columns: **Built** (✅ rows from PROTOTYPE-ARCHITECTURE §1) · **Simulated now** (🧪) · **Future scope** (🔭: secure element, MQTT/OTA, 4G, real auth + RLS, CPCB filing, UPI, survival model on real batches, contamination vision, vendor integrations, carbon reporting). Each item links to the VISION section. This page is the deck's "future scope" made visible.

### 5.12 `/how/unit`, `/how/engine`, `/how/passport` (from sponsor pages)
Each: PageHeader + **dark flow diagram** (ex-FlowDiagram) + "See it live" panels + **criteria checklist** (ex-Criteria) listing the PS lines this part satisfies with proof chips.
- Unit: sensors → ESP32 → safety FSM → pump/motor; ingest.
- Engine: readings → calibrate → phase → maturity/anomaly/moisture → recommendations. Includes the model card summary (link `/model`).
- Passport: events → canonical → hash → chain → QR → verify.

### 5.13 Others
- `/units/[id]` (Bunker kit `Stat` + `Panel`): live gauges, connectivity, faults, "Stir now".
- `/ops` (phone-first; reuse `PhoneMock` styling on desktop, full-screen on mobile): today's tasks.
- `/fleet` (from `/fleet`): health table, simulated badges.
- `/status` (from `/status`): "All systems running." Units list (last seen) + services (Neon, ingest, simulator).
- `/model` (docs shell): model card: inputs, method, constants with "to verify" flags, interval method, "simulated data only" note, `ml/report.md`.
- `/docs` (DocsShell): architecture, API, honest limits.
- `/login`: 4 role cards.

## 6. Port procedure (Q0 in the build plan)
1. Copy `~/bunker/apps/web/{app/layout.tsx, app/globals.css, app/fonts/, app/(site)/layout.tsx, app/not-found.tsx, app/error.tsx, components/{ui,kit,site,landing,guide,threat,live,drill,ceremony,proofs,verify,status,books,sponsors,docs}, lib/ui, lib/utils.ts, components.json, postcss/tailwind config}` into `apps/web/src/…`. Copy the files; don't add a git link to the bunker repo.
2. Delete Bunker-only code (§1 Drop list). Fix imports until `pnpm build` passes with placeholder content.
3. Apply §2 tokens. Rename `ThreatChip` → `UnitChip`, `ThreatGauge` → `PhaseGauge`, `EconomyMap` → `FleetMap`, `ProofWall` stays.
4. Replace all copy with §5; grep for leftover words: `rg -i "hedera|ens|x402|bloxchain|agent|quantum|threat|vault|hbar|usdc"` must return nothing in `src/`.
5. Screenshot `/`, `/live`, `/b/…`, `/correct`, `/drill`, `/proofs` next to the matching `ref-bunker/` shots; spacing and rhythm should match.
Licence: Bunker is MIT (owner's). The fonts are SIL OFL. The pipeline hero came from a 21st.dev component; copy its attribution from `~/bunker/docs/03-design/COMPONENTS.md §4` into our README.
