---
doc: decisions
status: live
last_updated: 2026-12-11
---

# Decisions
| ID | Decision | Why | Status |
|---|---|---|---|
| D-01 | Enter **PS02 Waste Management** with "CompostIQ" (PS's own name kept; team may rename) | PS01/PS03 full; PS02 is mostly software, cheap hardware, law-driven demand, few entries (14–18 on 11 Dec) | [CONFIRMED] owner chose, 11 Dec |
| D-02 | Prototype device link = **signed HTTPS POST**, commands returned in the response. MQTT/EMQX only in the vision | Vercel functions can't hold MQTT connections; one less service to run | [DECISION] |
| D-03 | **Per-unit HMAC-SHA256 secret** (provisioned once) for prototype signatures; ECDSA + ATECC608B secure element in the vision | Cheap, testable, enough to show tamper/replay rejection | [DECISION] |
| D-04 | **Neon Auth** (email OTP) + Postgres RLS for tenants | One vendor with the DB; RLS keeps societies apart even if app code slips | [DECISION] |
| D-05 | Firmware on **Arduino-ESP32 via PlatformIO** for the prototype; ESP-IDF in the vision | Faster to build; libraries for DS18B20/HX711/INA219 exist | [DECISION] |
| D-06 | Unit form factor: vertical bucket + paddle (option A) recommended; hardware lead decides | Easiest to seal, insulate and weigh | open, decide at P5 |
| D-07 | `readings` as TimescaleDB hypertable if `CREATE EXTENSION timescaledb` works on our Neon project | Neon supports it (Apache-2 features only) | test at P0.3 |
| D-08 | Keep simulated units alive by Vercel cron vs a local `pnpm sim` | Cron gives a live public link; local is free and simpler | decide at P3.5 |
| D-09 | Fingerprint chart library: visx vs uPlot | 20-min spike first | decide at P6.3 |
| D-10 | Maturity shown as **range + reasons**, never a single %; harvest needs a human inspection | PS text demands estimates be labelled; no single maturity test exists (EPA) | [DECISION] |
| D-12 | **Prototype UI = the Bunker shell** (`~/bunker/apps/web`, owner's MIT repo): port the real components, replace all words, numbers and routes. Mapping in `PROTOTYPE-UI-MAP.md` | Owner: "absolutely beautiful… product level feel"; saves days of UI work; overrides the earlier "don't reuse other project code" default for this project | [CONFIRMED] owner, 11 Dec |
| D-13 | Brand accent **ember `#C2410C`** instead of Bunker blue; warn becomes ochre | Compost heat; gives CompostIQ its own identity. Two-token swap back to blue if the team prefers | [DECISION] |
| D-14 | **Hackathon scope = PROTOTYPE-ARCHITECTURE** (working slice of every vision layer; each part Built / Simulated / Future). The fuller SYSTEM-ARCHITECTURE + BUILD-PLAN become reference | Owner: prototype shows the vision, the rest is future scope | [CONFIRMED] owner, 11 Dec |
| D-15 | Demo auth: 4 role cards + signed cookie, roles checked server-side; Neon Auth + RLS shown as future scope | Meets D11 (role-based access) and saves a day | [DECISION] |
| D-16 | A `/roadmap` page and a `/proofs` wall are part of the product | Makes "future scope" and PS coverage visible to judges, as Bunker's proof wall did | [DECISION] |
| D-11 | No carbon-credit revenue pitched for bulk-generator societies; CO₂e only as a labelled estimate | Gold Standard method excludes legally mandated processing (RESEARCH F-22) | [DECISION] |
| D-17 | Plain SQL (`schema.sql`) on the Neon HTTP driver instead of Drizzle; race-safe chain append in **one CTE** (conditional head update + insert) | Fewer moving parts, no interactive transactions needed on serverless; behaviour is covered by live-DB tests | [DECISION] |
| D-18 | The simulator runs **inside the app** through the same signed ingest, ticked on page polls, a daily Vercel cron and a 10-minute GitHub Action | Hobby cron is daily only; keeps the live link moving; proves the real path | [DECISION] |
| D-19 | Unauthenticated ingest failures never touch a unit's health or alerts; only signature-verified failures raise a warning that auto-clears in 30 min | Found by our own e2e test: anyone could have flagged PWI-A as faulty | [DECISION] |
| D-20 | Safety interlocks are one table (`safety.ts` + `safety-vectors.json`) shared with C++ through a generated header | The drill and the firmware cannot disagree | [DECISION] |
| D-21 | Why-now section uses our own summaries with a "not a quotation" note instead of quotes | We have not yet copied verbatim text from the gazette or the news article (Q-15) | [DECISION] |
