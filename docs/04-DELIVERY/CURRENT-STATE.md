---
doc: current-state
status: live
last_updated: 2026-12-11
---
## 11 Dec 2026: what is real
| Area | State |
|---|---|
| Live site | https://compostiq.vercel.app (Vercel, region sin1) on Neon `compostiq` (ap-southeast-1) |
| Device path | Real: signed HTTPS ingest with HMAC, window, sequence, quarantine, hour summaries. Exercised by the simulator and by 11 integration tests |
| Units | **All six are simulated** (PWI-A, B, C, GKP-A, B, C) and labelled. PWI-A becomes real with `tools/provision-unit.mjs PWI-A --real` |
| Engine | Real, pure TypeScript, 58 tests. Maturity model constants are first-version and flagged to verify; fitted on simulated data only |
| Passport | Real: append-only triggers, hash chain, browser verify, terminal verify (independent implementation) |
| Correction loop | Real on simulated units (command, device decision, spray, re-measure). Not yet run on hardware |
| Safety | Table shared by TS and C++; 19/19 vectors pass in both. Firmware `main.cpp` not compiled or flashed |
| Auth | Demo role picker with real server-side role and society checks. No real login |
| Market | Real flow on **demo** buyers and a **placeholder** price band |
| Compliance | Own layout (print + CSV); CPCB portal format not matched (Q-05) |
| CO₂e | Labelled range; constants not re-checked against the source (Q-08) |
| Not built | LLM copilot and photo contamination check (not a PS demand); offline buffer on flash (RAM buffer only); OTA, MQTT, secure element |
| Tests | engine 58, web 22 (live Neon), firmware 19 vectors, Playwright security 12 + flows 10 + axe 9 + mobile 9 |


# Current state
| Area | State |
|---|---|
| Docs | Full set written 11 Dec (vision, PRD, prototype arch, hardware, data model, design system, build plan, deck, video, hackathon plan, research) |
| Code | Nothing built yet. Kit scaffold only |
| Hardware | Not bought |
| Deployed | No |
| Real vs simulated | — |
Next: P0 setup once Q-13 (Neon + Vercel) is answered.
