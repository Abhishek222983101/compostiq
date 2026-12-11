---
doc: hackathon-plan
status: filled
last_updated: 2026-12-11
---

# CompostIQ: event brief, team plan, 36-hour plan
QUASAR 5.0 · PS02 Waste Management · 36-hour offline hackathon · **23–24 Jan 2027**, VPPCOE&VA, Sion (East), Mumbai · Teams of 2–4 · ₹1.5 L pool, **₹30,000 to the winner of each PS** (one winner per PS).
Companion docs: `03-SYSTEM/VISION-ARCHITECTURE.md` (what and why) · `PITCH-PPT-CONTENT.md` (deck) · `VIDEO-SCRIPT.md` (video) · `04-DELIVERY/BUILD-PLAN.md` (build).

## 1. Event facts (checked 11 Dec 2026)
| Item | Detail | Source |
|---|---|---|
| Site | https://quasar-vppcoe.vercel.app (PS PDF, template, tracks) | organiser |
| Unstop | https://unstop.com/hackathons/quasar-50-36-hour-international-hackathon-vasantdada-patil-pratishthans-college-of-engineering-and-visual-art-1772406 | Unstop |
| Entry cap | First **100 PPTs per PS**, first come first served. PS01 Fintech and PS03 EdTech were full (100/100) on 11 Dec; PS02 had 14–18 | site banner |
| Registration closes | **21 Dec 2026** | site + Unstop |
| PPT submission | 1 Dec → **25 Dec 2026** (Unstop: 25 Dec 01:29 pm EST = 11:59 pm IST) | site + Unstop |
| Round 1 | **Online PPT presentation, 5 min per team**, between 20 and 30 Dec; invite by email | Unstop |
| Results | 1–2 Jan 2027 | site + Unstop |
| Final | 23–24 Jan 2027, offline, 36 h: present to judges → get feedback → improve → final evaluation | Unstop |
| Judging (terms) | Innovation, problem understanding, technical feasibility, implementation, potential impact, presentation quality | site Terms §04 |
| Template rules | Slide 0 + exactly 5 slides; 1–2 min pitch video link on Slide 5; file `teamname_PSnumber_projectname`; AI-generated PPT content prohibited; references required | template slide 7 |
| PS02 contact | Dheeraj Sarfare, +91 86920 42774 | track page / template |
| General | quasar@pvppcoe.ac.in · +91 98201 12919 · +91 78880 97989 | site |
| Sponsor | "Powered by ATS" on the PS02 video; likely Aniruddha Telemetry Systems (Mumbai IoT/telemetry) `[ASSUMED]` | PS video, LinkedIn |
| Fintech/EdTech/Vibration/Design | Other PS; full text in `source/quasar-5-problem-statements.pdf` | site |

## 2. Open questions (ask the PS02 contact first; log answers in `04-DELIVERY/OPEN-QUESTIONS.md`)
| # | Question | Why it matters |
|---|---|---|
| Q-01 | May we bring a pre-built unit and data collected before 23 Jan? Is pre-written code allowed? | Decides whether we show our December batch |
| Q-02 | Is a bench prototype acceptable, or must it be installed in a real society? | PS says "install in a housing society" |
| Q-03 | Is there mains power and Wi-Fi at our table? Can we bring water/compost to the venue? | Demo logistics |
| Q-04 | Is the pitch video mandatory? (Template: yes; Unstop: optional) | Make it anyway |
| Q-11 | Is "ATS" Aniruddha Telemetry Systems? Will they judge PS02? | Tune the pitch to telemetry |

## 3. Team roles (4 people)
| Role | Owns | Pre-hack focus | Hackathon focus |
|---|---|---|---|
| **R1: Platform lead** (owner) | Next.js app, ingest, chain, engine, deploy | BUILD-PLAN P0–P4, P6–P10 | Integrate judges' feedback, keep the demo green |
| **R2: Hardware & firmware** | Unit build, wiring, calibration, firmware, safety | HARDWARE.md, BUILD-PLAN P5, start the real batch | Unit on the table, interlock demo, live data |
| **R3: Data & ML** | Simulator, maturity model, anomaly rules, calibration data, ml/ report | P3, P4.8, germination test, moisture calibration | Model tuning on real data, estimate wording |
| **R4: Pitch & design** | Deck, video, screenshots, research facts, demo script | PITCH-PPT-CONTENT, VIDEO-SCRIPT, nursery price calls (Q-07) | Final pitch, Q&A lead, photos/video |
With 3 people: R3's work splits between R1 (engine, sim) and R2 (calibration).

## 4. Timeline
```mermaid
gantt
    title CompostIQ road to QUASAR 5.0
    dateFormat YYYY-MM-DD
    section Round 0 (PPT)
    Register team on Unstop (by 21 Dec)  :crit, r0, 2026-12-11, 2d
    Read docs, assign roles               :a1, 2026-12-11, 1d
    Order parts                           :crit, a0, 2026-12-11, 1d
    App P0–P4 + passport (screens)        :a2, 2026-12-12, 5d
    Deck draft in own words               :a3, 2026-12-13, 4d
    Unit sensors wired + batch started    :a4, 2026-12-14, 4d
    Video record + edit                   :a5, 2026-12-16, 2d
    Submit PPT                            :milestone, m1, 2026-12-18, 0d
    section Round 1 (online, 5 min)
    Rehearse 5-min pitch ×3               :b1, 2026-12-19, 2d
    Online presentation window            :b2, 2026-12-20, 10d
    section Pre-final build
    Full prototype (BUILD-PLAN P5–P10)    :c1, 2026-12-21, 20d
    Calibration + germination test        :c2, 2027-01-05, 7d
    Dry run of the 36 h plan              :c3, 2027-01-18, 2d
    section Final
    36-hour hackathon                     :crit, d1, 2027-01-23, 2d
```

## 5. The 36 hours (assumes we may bring the unit and code, Q-01; if not, see §5.2)
### 5.1 If prior work is allowed: refine, don't rebuild
| Hours | All / R1 | R2 | R3 | R4 |
|---|---|---|---|---|
| H0–H2 | Set up table, power, Wi-Fi; deploy check; first judge round: take notes | Unit check + interlock sheet | Load latest batch data | Pitch v1 to judges |
| H2–H10 | Top 3 judge requests | Fix hardware asks (e.g. more sensors, tray) | Re-fit maturity on real data | Update deck with feedback |
| H10–H14 | ⭐ items: offline buffer, compliance PDF | Film interlocks again | Anomaly verdicts | Screenshots |
| H14 | **Integration freeze** | | | |
| H14–H24 | Polish, error states, phone check | Spare-parts ready | Estimate wording, Hindi/Marathi strings | Rehearse ×3 |
| H24–H32 | Sleep in shifts (2 at a time) | | | |
| H32–H36 | Final demo runs ×2, backup recording ready | Unit ready | | Final pitch |

### 5.2 If everything must be built on site
Build order = BUILD-PLAN cut line "Deck-only" plus firmware sensors + safety; skip marketplace polish and compliance PDF; simulated units carry the fleet story. Bring parts pre-soldered only if allowed.

## 6. Demo script (3 minutes, at the table)
1. (0:00) "Since April, 4,860 Mumbai societies must compost on site and prove it." Point at the unit.
2. (0:15) Drop peels in: the weight jumps on the screen; "signed by this unit".
3. (0:35) Show moisture too low → recommendation with formula → Approve → pump sprays → stir → "Re-check in 10 min" (show a recorded re-check from earlier: "38% → 53%").
4. (1:05) Safety: start a stir, open the lid → motor stops, fault logged. "The server can't override this."
5. (1:25) Batch page: temperature fingerprint, phases, Estimate "ready in 9–14 days" + reasons. "A range, because there's no single maturity test, and your own rules say estimates must be labelled."
6. (1:55) Scan the QR on a bag with a judge's phone → passport → Verify → seal.
7. (2:20) Tamper: run `tools/tamper.mjs` → Verify again → red break at that event. "Nobody, not even us, can quietly edit a batch."
8. (2:40) Society dashboard: kg processed, compost made, compliance pack; fleet with simulated units (labelled). Close: "Every kilo, proven."
Backup: if Wi-Fi dies, switch to replay mode (labelled) and the recorded interlock video.

## 7. Judge Q&A prep
| Likely question | Answer (short) |
|---|---|
| "Is your sensor data real?" | Yes; the unit's here. Readings are signed by it; simulated units are labelled "Simulated" everywhere. |
| "How do you know the moisture % is right?" | Calibrated against oven/microwave-dry samples (5 points, r² shown in the app); we re-measure after every correction. |
| "How is maturity calculated?" | Phase detection from core-vs-ambient temperature + a compost-kinetics model (Haug's first-order decay with temperature correction), calibrated per batch from mass loss; shown as a range with reasons; checked against a germination test. |
| "Why not just show 81% ready?" | The PS says estimates must be labelled and never shown as measured. One number hides uncertainty; a range with reasons is honest. |
| "A 20 L bin won't reach 55 °C." | Often true. We insulate, and the model handles cooler batches with wider ranges. Pathogen kill needs > 55 °C for 3 days (EPA); v2 adds an interlocked heater step. We don't claim pathogen-free without that. |
| "What stops someone faking data?" | Signatures stop tampering in transit and in the database. Physical cross-checks (weight vs lid events, ΔT behaviour), photos and inspections stop "probe in a cup of water". |
| "Why would a society pay?" | SWM 2026 needs on-site processing and annual returns; BMC fines are coming. We produce the records automatically and the compost has value. |
| "How does it scale?" | Multi-tenant from day one; simulated fleet shows 6 units / 2 societies; production uses MQTT + secure element + OTA; other vendors' machines can feed the passport. |
| "What if Wi-Fi is down?" (telemetry sponsor) | The unit buffers and sends in order later; it keeps stirring on schedule but never sprays offline. Production option: 4G modem for basements. |
| "Is this blockchain?" | No. A hash chain + optional public timestamp is enough to make edits visible, without tokens or fees. |
| "FCO compliance?" | We attach lab reports for compost sold for agriculture; we never call a batch certified without one. |
