---
doc: start-here
status: filled
last_updated: 2026-12-11
---
# CompostIQ: start here
> A smart society compost unit + platform that turns every batch into a signed, verifiable **Batch Passport**. QUASAR 5.0 PS02 (Waste), 23–24 Jan 2027. People new to the project: read `01-BUSINESS/PROJECT-OVERVIEW.md`. Deck team: `01-BUSINESS/PITCH-PPT-CONTENT.md`.

## Read in this order (read only what the task needs)
| File | Holds | Read when |
|---|---|---|
| `04-DELIVERY/PROTOTYPE-BUILD-PLAN.md` | **Hackathon build: phases Q0–Q13, live checklist** | Every build session (current phase only) |
| `04-DELIVERY/BUILD-PROMPT.md` | **Paste-in build prompt** (loop, security, gates); change only the last 3 lines | Start of every build session |
| `03-SYSTEM/PROTOTYPE-ARCHITECTURE.md` | **What we build for the hackathon** (Built / Simulated / Future per module, PS coverage) | While building |
| `03-SYSTEM/PROTOTYPE-UI-MAP.md` | Every page mapped from the Bunker UI, with copy | Any UI work |
| `03-SYSTEM/HARDWARE.md` | Unit, wiring, calibration, safety tests | Hardware work |
| `03-SYSTEM/SYSTEM-ARCHITECTURE.md` · `04-DELIVERY/BUILD-PLAN.md` | Fuller build (reference, after the event) | Only when asked for more depth |
| `03-SYSTEM/DESIGN-SYSTEM.md` | Direction, anti-slop rules, tokens | Any UI work |
| `04-DELIVERY/CURRENT-STATE.md` | Real vs mocked | Before a demo |
| `04-DELIVERY/OPEN-QUESTIONS.md` · `DECISIONS.md` | Unknowns · locked choices | Session start · before reversing |
| `02-PRODUCT/PRD.md` · `WORKFLOWS.md` | Requirement IDs · journeys | Before changing a feature |

## Current state
| | |
|---|---|
| Stage | **Built and deployed** (11 Dec). Live: https://compostiq.vercel.app · repo: https://github.com/Abhishek222983101/compostiq |
| Next | Build the real unit (HARDWARE.md), compile + flash firmware, start the real batch; add verbatim quotes; rebuild the PPT screenshots |
| Blocking questions | Q-16 compile firmware · Q-17 real unit · Q-01 pre-built allowed? · Q-03 registered by 21 Dec? |
| Live link | https://compostiq.vercel.app |

## Hard rules
1. Measure, don't claim: estimates always labelled, as ranges with reasons.
2. Simulated and replayed data are labelled everywhere.
3. Firmware owns safety; the server can only ask.
4. `batch_events` is append-only; never edit the chain.
5. No paid API calls in dev/tests; secrets only in `.env`.
6. Never invent numbers or sources; see `01-BUSINESS/RESEARCH.md`.

## Truth labels
`[CONFIRMED]` · `[OBSERVED]` · `[ASSUMED]` · `[UNKNOWN]` · `[DECISION]`
