<div align="center">

<img src="docs/assets/hero.svg" alt="CompostIQ: every kilo, proven" width="100%"/>

<p>
<a href="https://compostiq.vercel.app"><img alt="Live demo" src="https://img.shields.io/badge/live%20demo-compostiq.vercel.app-C2410C?style=for-the-badge&logo=vercel&logoColor=white"/></a>
<a href="https://compostiq.vercel.app/live?tour=1"><img alt="Judge tour" src="https://img.shields.io/badge/judge%20tour-3%20minutes-09090b?style=for-the-badge"/></a>
<a href="https://compostiq.vercel.app/proofs"><img alt="Proof wall" src="https://img.shields.io/badge/PS02%20proof%20wall-14%20demands-0f7b4b?style=for-the-badge"/></a>
</p>
<p>
<img alt="QUASAR 5.0" src="https://img.shields.io/badge/QUASAR%205.0-PS02%20Waste%20Management-C2410C?style=flat-square"/>
<img alt="Engine tests" src="https://img.shields.io/badge/engine%20tests-58%20passing-0f7b4b?style=flat-square"/>
<img alt="Web tests" src="https://img.shields.io/badge/web%20tests-22%20passing-0f7b4b?style=flat-square"/>
<img alt="C++ safety vectors" src="https://img.shields.io/badge/firmware%20safety%20vectors-19%2F19-0f7b4b?style=flat-square"/>
<img alt="e2e" src="https://img.shields.io/badge/e2e%20%2B%20axe-passing-0f7b4b?style=flat-square"/>
<img alt="Licence" src="https://img.shields.io/badge/licence-MIT-5f6068?style=flat-square"/>
</p>

**A smart compost unit and platform for housing societies.**<br/>
It weighs what goes in, corrects itself within safe limits, estimates when the compost is ready as an honest range, and gives every batch a **passport anyone can verify**.

[Try it](#-try-it-in-3-minutes) · [The problem](#-the-problem) · [PS02 checklist](#-ps02-every-demand-ticked-with-a-proof) · [Architecture](#-architecture) · [Built vs future](#-built-today-vs-future-scope) · [Run it](#-run-it) · [Honest limits](#-honest-limits)

</div>

---

## ▶ Try it in 3 minutes

> No sign-up. Open the live site and press **Start the judge tour**, or follow these eight stops. Every step opens a real page.
>
> Prefer to watch first? A 100-second screen capture of the live site is in [`docs/assets/demo-tour.mp4`](docs/assets/demo-tour.mp4).

| # | Stop | What to do | What you will see |
|---|---|---|---|
| 1 | [**Live**](https://compostiq.vercel.app/live) | Watch the map for ten seconds | Six units in two societies, readings arriving as moving dots. Grey is simulated and labelled |
| 2 | [**Batch**](https://compostiq.vercel.app/b/PWI-A-0042) | Hover the curve | Phase gauge, temperature fingerprint, and an estimate as a **dashed range with reasons** |
| 3 | [**Correct**](https://compostiq.vercel.app/correct?batch=PWI-B-0007) | Sign in as the operator, press Approve | Formula, signed command, interlocked spray, ten-minute re-check, before and after saved |
| 4 | [**Drill**](https://compostiq.vercel.app/drill) | Press Run the drill | Lid opens mid-stir, the motor stops. 5 L spray refused. Gap in readings handled. 6 of 6 pass |
| 5 | [**Passport**](https://compostiq.vercel.app/p/GKP-B-0003) | Press Verify, then **Break the chain**, then Verify | A seal stamps in. After an edit, the exact event where it breaks is named |
| 6 | [**Market**](https://compostiq.vercel.app/market) | Open *Verify now* on a listing | Grade B with its evidence, "not lab-certified", suggested buyers with reasons |
| 7 | [**Society**](https://compostiq.vercel.app/s/PWI) | Sign in as the society admin | Totals traced to passports, orders, compliance pack (print and CSV) |
| 8 | [**Proofs**](https://compostiq.vercel.app/proofs) | Filter by status | Every problem-statement line with a link that opens |

<table>
<tr>
<td width="50%"><img src="docs/assets/shots/batch.png" alt="Batch page: phase gauge, fingerprint and estimate"/><br/><sub><b>Batch</b>: phase from real temperature, estimate as a labelled range with reasons</sub></td>
<td width="50%"><img src="docs/assets/shots/correct.png" alt="Moisture correction loop"/><br/><sub><b>Correct</b>: the unit asks, a person approves, the unit checks again</sub></td>
</tr>
<tr>
<td><img src="docs/assets/shots/passport.png" alt="Passport verified"/><br/><sub><b>Passport</b>: 669 events verified in your browser</sub></td>
<td><img src="docs/assets/shots/passport-broken.png" alt="Passport broken at the edited event"/><br/><sub><b>Edit one event</b> and Verify names it</sub></td>
</tr>
<tr>
<td><img src="docs/assets/shots/live.png" alt="Live fleet"/><br/><sub><b>Live</b>: real units ember, simulated units grey and labelled</sub></td>
<td><img src="docs/assets/shots/market.png" alt="Market"/><br/><sub><b>Market</b>: grade, evidence, an indicative price, a passport to verify</sub></td>
</tr>
</table>

---

## 🧭 The problem

- **The law changed.** Under the **SWM Rules 2026** (in force 1 April 2026) a *bulk waste generator*, meaning 20,000 m² or more, 40,000 L of water a day or 100 kg of waste a day, **residential societies included**, must process wet waste on site (or buy certificates) and file an annual return by 30 June.
- **Mumbai is enforcing it.** BMC estimates about **4,860** such societies (HT; other outlets print 4,680); enforcement began on 1 June 2026 in S ward and N ward.
- **Composting fails quietly.** Too wet and it smells, too dry and it stops, small bins may never reach the 55 °C that kills pathogens, and there is **no record** of what happened or whether it is finished. No single maturity test exists.
- **Today's options** (machines at ₹1.2 to 12 lakh, bin apps, the BMC fee route) leave the proof on a panel or nowhere.

> Sources and confidence for every number: [`docs/01-BUSINESS/RESEARCH.md`](docs/01-BUSINESS/RESEARCH.md).

## 💡 The idea: *measure, don't claim*

<img src="docs/assets/loop.svg" alt="Sense, Correct, Estimate, Prove" width="100%"/>

| | What makes CompostIQ different | Where to see it |
|---|---|---|
| 🔏 | **Signed data.** Every reading is signed by the unit and numbered. A bad signature, a replay or a gap is set aside and never stored in a batch | [Docs](https://compostiq.vercel.app/docs), [`ingest.ts`](apps/web/src/lib/server/ingest.ts) |
| ⛓️ | **The Batch Passport.** Every event is chained to the previous one by a SHA-256 hash. Edit anything and Verify shows the exact event | [Passport](https://compostiq.vercel.app/p/GKP-B-0003) |
| 🔁 | **A real control loop.** Formula, approval, interlocked action, ten-minute re-check, before and after saved as evidence | [Correct](https://compostiq.vercel.app/correct?batch=PWI-B-0007) |
| 🧪 | **Honest AI.** Maturity is a *range with reasons and a model version*, always labelled **Estimate**, never one fake number. Even the organiser's own mock-up shows "81 % ready"; their problem statement says estimates must be labelled | [Model card](https://compostiq.vercel.app/model) |
| 🛡️ | **Safety lives in the unit.** The server can only ask. The firmware owns lid, caps, tank, stall and boot. One shared table runs in TypeScript **and** C++ | [Drill](https://compostiq.vercel.app/drill), [`safety-vectors.json`](packages/engine/src/safety-vectors.json) |

<img src="docs/assets/chain.svg" alt="Hash chain: edit one event and it breaks there" width="100%"/>

---

## ✅ PS02: every demand, ticked with a proof

Status is honest: ✅ **proven** (opens something that runs or is tested) · 🟦 **works on simulated units** · 🎥 **needs the real unit** (the hardware is on the build plan and in the video).

| | ID | The problem statement asks for | State | Proof |
|---|---|---|---|---|
| 🎥 | **D1** | A functional prototype with **actual sensor data** | ESP32 firmware, wiring, BOM and calibration plan are written; flips to ✅ when the real unit's readings arrive | [Unit](https://compostiq.vercel.app/units/PWI-A) · [`HARDWARE.md`](docs/03-SYSTEM/HARDWARE.md) |
| 🟦 | **D2** | **Safe operation**, interlocks, control limits | Lid, e-stop, caps, tank, stall, offline, boot: 19 shared vectors pass in TypeScript **and** C++ | [Drill](https://compostiq.vercel.app/drill) · [`make -C firmware test`](firmware) |
| 🟦 | **D3** | Automated **stirring** at intervals, alerts when due | Interval by phase, urgent above 65 °C, operator task card | [Operator](https://compostiq.vercel.app/ops) · [`stir.ts`](packages/engine/src/stir.ts) |
| 🟦 | **D4** | **Water quantity** recommendation, **re-check** after mixing | `W = M(t−m)/(1−t)`, approval, signed command, 10-minute re-check | [Correct](https://compostiq.vercel.app/correct?batch=PWI-B-0007) |
| ✅ | **D5** | AI **maturity estimates, labelled as estimates** | Range + reasons + model version; honesty test enforces it | [Batch](https://compostiq.vercel.app/b/PWI-A-0042) · [Model card](https://compostiq.vercel.app/model) |
| ✅ | **D6** | **Anomaly detection**: disconnected, stale, faulty sensors | Sentinels (85/−127 °C), flatline, stale, offline, too hot/wet/dry, stalled, weight jump, robust z | [Alerts](https://compostiq.vercel.app/units/PWI-B) |
| ✅ | **D7** | **Unique ID**, the complete journey intake → harvest | Hash-chained passport, QR, in-browser verify, tamper demo | [Passport](https://compostiq.vercel.app/p/PWI-A-0041) |
| ✅ | **D8** | **Active → Curing → Ready**, operator approval before harvest | Stage rail with gates: role, phase, passed inspection | [Stages](https://compostiq.vercel.app/b/GKP-B-0004) |
| ✅ | **D9** | Quality claims need **evidence** | Grade shows its evidence; no "certified" wording without a lab report | [Market](https://compostiq.vercel.app/market) |
| ✅ | **D10** | **Inventory, listings, buyers, prices, orders, reuse** | Bags, listings, suggested buyers with reasons, indicative price band, orders, internal reuse | [Market](https://compostiq.vercel.app/market) · [Society](https://compostiq.vercel.app/s/PWI) |
| ✅ | **D11** | **Role-based access** (4 roles) | Checked on the server for every action and every society; IDOR tested | [Try a role](https://compostiq.vercel.app/login) |
| ✅ | **D12** | **Report** waste processed and compost produced, estimates labelled | Totals are sums of weighed events; CO₂e is a dashed range with its method | [Impact](https://compostiq.vercel.app/impact) |
| 🟦 | **D13** | **One unit now, many later** | Six units, two societies, one signed API | [Fleet](https://compostiq.vercel.app/live) |
| ✅ | **D14** | **Compliance** for bulk generators under SWM Rules 2026 | Compliance pack: print-ready sheet and CSV, each row links to a passport | [Pack](https://compostiq.vercel.app/s/PWI) |

The full wall, with notes on each row: **[compostiq.vercel.app/proofs](https://compostiq.vercel.app/proofs)**.

---

## 🏗 Architecture

```mermaid
flowchart LR
  subgraph Edge["Edge: the unit"]
    S["DS18B20 ×2 · moisture · load cell · lid · float"] --> FW["ESP32 firmware<br/>safety FSM · HMAC · seq"]
    FW --> A["Pump · stirrer"]
  end
  SIM["Simulator<br/>same signed API"] --> ING
  FW -- "signed HTTPS, every minute" --> ING
  ING -- "commands in the response<br/>(the unit may refuse)" --> FW
  subgraph App["Next.js on Vercel"]
    ING["Ingest<br/>verify · order · quarantine"] --> ENG["Engine (pure TS)<br/>phase · maturity · anomaly · moisture"]
    ENG --> CH["Chain<br/>canonical → SHA-256 → append"]
    UI["Pages + API<br/>roles checked on the server"]
  end
  CH --> DB[("Neon Postgres<br/>append-only triggers")]
  DB --> UI
  ML["ml/ (Python, offline)<br/>fit + conformal intervals"] -. "constants" .-> ENG
```

```mermaid
sequenceDiagram
  autonumber
  participant U as Unit (ESP32)
  participant I as Ingest
  participant E as Engine
  participant D as Postgres
  participant O as Operator (phone)
  U->>I: POST readings + HMAC(secret, unit.ts.sha256(body))
  I->>I: signature, ±300 s window, seq continuity
  alt bad signature, replay or gap
    I-->>U: 401 / 409 (expected_seq) and quarantine
  else valid
    I->>D: readings, then one hash-chained event per completed hour
    I->>E: phase, estimate, anomalies, recommendation
    I-->>U: queued commands
  end
  E-->>O: "Too dry: add 1.17 L (formula shown)"
  O->>I: Approve
  I->>U: spray 1170 ml (cap-checked here AND by the unit)
  U->>I: cmd_done (or cmd_refused + reason)
  Note over E,D: 10 minutes later: re-measure, save before/after/outcome in the passport
```

| Layer | Choice | Why |
|---|---|---|
| Unit | ESP32, Arduino framework, PlatformIO. 2× DS18B20, capacitive moisture, load cells + HX711, INA219, reed switch, float | Cheap (about ₹6,000 to 8,500), buyable in India ([BOM](docs/03-SYSTEM/HARDWARE.md)) |
| Safety | One decision table, `safety-vectors.json`, run by **both** `safety.ts` and C++ `safety.cpp` | The drill page and the unit cannot disagree |
| App | Next.js 16, React 19, Tailwind 4; the **Bunker** UI shell with an ember accent | A product-grade look; every word and route is CompostIQ's |
| Data | Neon Postgres. Append-only triggers on passport events. Race-safe chain append in **one CTE statement** (conditional head update + insert) | No lost or forked chains without an interactive transaction |
| Trust | HMAC-SHA256 per unit, secrets encrypted AES-256-GCM at rest, SHA-256 hash chain, canonical JSON, same code in browser and server | Verifiable by anyone, tested for byte parity |
| Engine | Pure TypeScript, 58 tests. Python (`ml/`) fits constants offline | No hidden calls; no LLM in the control path |

<details>
<summary><b>Security model</b> (what is enforced, where, and how it is tested)</summary>

| Threat | Defence | Test |
|---|---|---|
| Forged or edited readings | HMAC over unit + timestamp + body hash; ±300 s window; constant-time compare | `chain.test.ts`, `ingest.test.ts` (flipped byte, wrong secret, stale, future) |
| Replay, gaps | Strict sequence continuity; 409 with `expected_seq`; quarantine | `ingest.test.ts`, drill step 5 on a real signed path |
| Anyone claiming to be a unit | Unauthenticated failures **cannot** touch a unit's health or alerts | `security.spec.ts` |
| Editing history | Append-only triggers; hash chain; Verify in the browser and `tools/verify.mjs` | `db.test.ts`, `chain.test.ts`, `tools/tamper.mjs` |
| Role escalation, cookie forgery | Signed HttpOnly cookie, edit/expiry/garbage rejected; every route calls `requireRole` | `session.test.ts`, `security.spec.ts` |
| Reading another society's data (IDOR) | `canSeeSociety` on every unit/batch/order/society route | `security.spec.ts` |
| Unsafe commands | Same caps checked at the API and again by the unit; refused commands are never queued | `safety.test.ts`, `rules.test.ts`, drill |
| Stock going negative | Conditional update + `CHECK` constraint | `db.test.ts` |
| Spreadsheet formula injection | CSV cells starting `= + - @` are prefixed | `api/compliance` |
| Bad uploads | JPEG/PNG/WebP only, magic-byte check, ≤ 400 KB, never rendered as HTML | `inspect` route |
| Browser attacks | CSP, `frame-ancestors none`, `nosniff`, no stack traces to clients | `security.spec.ts` |
| Secrets | Only in `.env` / Vercel env; unit secrets AES-GCM at rest; never in logs or responses | `security.spec.ts` (no secret keys in public JSON) |

</details>

---

## 🧩 Built today vs future scope

<table>
<tr><th width="33%">✅ Built (runs on the live site)</th><th width="33%">🟦 Simulated now (labelled)</th><th width="34%">🔭 Future scope</th></tr>
<tr valign="top"><td>

- [x] Signed ingest, replay/gap/stale checks, quarantine
- [x] Phase detector, maturity range with reasons, anomaly rules
- [x] Moisture maths, approval, interlocked command, re-check
- [x] Hash-chained passport, QR, in-browser verify, tamper demo
- [x] Inspection + germination index, grade from evidence, stage gates
- [x] Bags, listings, suggested buyers, orders, internal reuse
- [x] Society dashboard, impact, compliance pack (print + CSV)
- [x] Four roles, society isolation, security headers
- [x] Safety table shared by TypeScript and C++ (19/19)
- [x] Fleet console, status page, ingest quarantine view
- [x] Operator view in English, हिंदी, मराठी

</td><td>

- [x] Five of six units, two societies
- [x] The unit's sensors until the hardware is on the table
- [x] Fault injection: unplug probe, dry spell, offline, load-cell glitch
- [x] Model fitted on simulated batches (`ml/report.md`)
- [x] Demo buyers, demo societies, a placeholder price band

</td><td>

- [ ] Secure element (ATECC608B), MQTT, over-the-air updates
- [ ] 4G option, solar and battery
- [ ] Public timestamp anchoring of passport heads
- [ ] Real login (phone OTP), row-level security, auditor role
- [ ] Filing straight to the CPCB portal, UPI payments, delivery
- [ ] Survival model on many real batches, photo contamination check
- [ ] Other vendors' machines feeding the same passport
- [ ] Carbon reporting under a registry method

</td></tr>
</table>

The full vision (11 modules, ML map, trust layer, schema): [`VISION-ARCHITECTURE.md`](docs/03-SYSTEM/VISION-ARCHITECTURE.md). What we build for the hackathon, module by module: [`PROTOTYPE-ARCHITECTURE.md`](docs/03-SYSTEM/PROTOTYPE-ARCHITECTURE.md).

---

## 🗂 Repository map

```text
compostiq/
├── apps/web/            Next.js app: pages, API routes, components, schema, scripts, tests, e2e
├── packages/engine/     Pure TypeScript: chain, signing, phase, maturity, anomaly, moisture, safety, market, simulator
├── firmware/            ESP32 firmware + the C++ safety table + native tests (make -C firmware test)
├── sim/                 Keep-alive runner for the simulated units (the simulator itself is in apps/web)
├── ml/                  Offline Python fit and conformal intervals, with report.md (simulated data only)
├── tools/               verify, sign-sample, provision-unit, tamper/untamper, vector + screenshot generators
├── data/                Calibration results and recorded batches (filled when the hardware runs)
├── docs/                The notebook, numbered in reading order
│   ├── 00-START-HERE.md       current state, rules, where to look next
│   ├── 01-BUSINESS/           overview, research + sources, deck content, video script, event plan
│   ├── 02-PRODUCT/            PRD (FR ids), workflows
│   ├── 03-SYSTEM/             vision + prototype architecture, UI map, hardware, data model, design system
│   ├── 04-DELIVERY/           build plans (Q0–Q13), build prompt, decisions, open questions, current state
│   ├── 05-SESSIONS/           session log
│   └── 06-HANDOFF/            changelog, handoff
└── AGENTS.md            Rules for coding agents working in this repo
```

Every folder has a README; `docs/00-START-HERE.md` tells a person or an agent what to read for each task.

## 🚀 Run it

```bash
git clone https://github.com/Abhishek222983101/compostiq && cd compostiq
pnpm install
cp .env.example .env        # DATABASE_URL (Neon), SESSION_SECRET, UNIT_SECRET_KEY, CRON_SECRET
pnpm db:push && pnpm db:seed
pnpm dev                    # http://localhost:3000
```

```bash
pnpm --filter @ciq/engine test      # 58 tests: chain, signing, rules, safety, simulator
make -C firmware test               # the same 19 safety vectors, in C++
pnpm --filter @ciq/web test         # session, database guarantees, signed ingest (live Neon)
pnpm --filter @ciq/web e2e          # Playwright: security + isolation, flows, axe, mobile
node tools/verify.mjs PWI-A-0041    # verify a passport from a terminal
node tools/tamper.mjs GKP-B-0003    # demo: edit one event as a DB owner…
node tools/verify.mjs GKP-B-0003    # …and watch Verify name it   (undo: tools/untamper.mjs)
```

**Real unit:** build from [`HARDWARE.md`](docs/03-SYSTEM/HARDWARE.md), run `node tools/provision-unit.mjs PWI-A --real`, flash [`firmware/`](firmware), and the unit's tag turns from *Simulated* to *Live*.

## 🔬 Honest limits

We would rather you hear these from us.

- **The fleet is simulated until the hardware is on the table.** Every simulated, replayed or demo value carries a visible tag. D1 on the proof wall says "needs the real unit".
- **The firmware's native safety tests run and pass; `src/main.cpp` has not yet been compiled or flashed on hardware.** See [`firmware/README.md`](firmware/README.md).
- **The maturity model is a first version** fitted on simulated batches. Its constants (Haug's 1.066 and 1.21, `k₂₀`) are flagged "to verify", and `/model` says so before anything else. Harvest always needs a person and a passed inspection.
- **We do not certify compost.** Grade A needs a lab report; grade B is germination plus inspection and is labelled *not lab-certified*.
- **Prices are a placeholder band**, buyers and societies are fictional demo data, and CO₂e constants are not yet re-checked against the source text (open question Q-08).
- **Login is a demo role picker** with real server-side checks; real authentication and row-level security are future scope.
- **The compliance pack uses our layout**; matching the CPCB portal's exact return format is an open question (Q-05).

Open questions and decisions: [`04-DELIVERY/OPEN-QUESTIONS.md`](docs/04-DELIVERY/OPEN-QUESTIONS.md) · [`DECISIONS.md`](docs/04-DELIVERY/DECISIONS.md) · current state: [`CURRENT-STATE.md`](docs/04-DELIVERY/CURRENT-STATE.md).

## 🙏 Credits

UI shell from the owner's own [Bunker](https://github.com/Abhishek222983101/bunker) project, whose landing hero is the 21st.dev *RevOps Pipeline Hero* (wrapcoders) and footer the 21st.dev *Halftone Wordmark Footer*, both recoloured. Fonts: Instrument Serif, Allo, IBM Plex Mono (SIL OFL). Sources for every fact are listed in [`RESEARCH.md`](docs/01-BUSINESS/RESEARCH.md).

<div align="center"><sub>Built for QUASAR 5.0 · VPPCOE&amp;VA, Mumbai · PS02 Waste Management · MIT licence</sub></div>
