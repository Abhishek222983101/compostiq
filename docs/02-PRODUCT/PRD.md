---
doc: prd
status: filled
last_updated: 2026-12-11
---

# CompostIQ: product requirements
Every line the PS asks for has an ID here, a priority, where it lives, and the proof we will show. Word-for-word PS: `01-BUSINESS/source/PS02-VERBATIM.md`. Full design: `03-SYSTEM/VISION-ARCHITECTURE.md`. Prototype scope: `03-SYSTEM/SYSTEM-ARCHITECTURE.md §2`.

**Priority:** **P0** = in the prototype and the final demo · **P1** = build if time allows · **P2** = deck/roadmap only.
**Status labels:** `[CONFIRMED]` from the PS · `[ASSUMED]` our reading · `[DECISION]` see DECISIONS.md.

## 1. The product in one line
A housing society's smart compost unit plus the platform behind it: it weighs and monitors every batch with real sensors, stirs and corrects moisture safely, estimates maturity honestly, and turns each batch into a signed, scannable **Batch Passport** that drives harvest approval, the marketplace and the society's SWM 2026 compliance record.

## 2. Essential requirements from the PS (cleaned table) → our IDs
The PDF's essential-requirements table is garbled by cell wrapping; this is the clean list, with the PS wording kept.

| PS essential requirement | PS description (short) | Our IDs |
|---|---|---|
| Waste Segregation | Wet and dry waste kept separately in designated bins | FR-01, FR-02 |
| Waste Collection & Segregation | Collect peels, tea leaves, suitable food waste; remove plastic, glass, metal | FR-02, FR-03 |
| Batch Management | Unique ID per batch; save waste type, starting weight, date, source | FR-10, FR-11 |
| Temperature Monitoring | Waterproof DS18B20 checks compost temperature | FR-05 |
| Moisture Monitoring | Capacitive sensor checks too wet / too dry | FR-06 |
| Moisture Management & Corrections | Small controlled spray if dry; dry leaves + airflow if wet; re-check | FR-15, FR-16, FR-17 |
| Automatic Stirring | Motorised mechanism stirs at suitable intervals | FR-13 |
| Smart Stirring & Moisture Control | Alert when stir due; recommend water / dry-material quantity; re-check after mixing | FR-14, FR-15, FR-16, FR-17 |
| Removable Collection Tray | Tray/drawer to take out finished compost after curing and checks | HW-07 |
| Weight Tracking | Load cell + HX711 records incoming and finished weight | FR-07, FR-27 |
| ESP32 & Live Data | Real readings to the server over Wi-Fi, MQTT or HTTP | FR-04, FR-08 |
| Dashboard, Alerts & AI | Live readings, trends, batch status; warn on unusual readings; suggest actions | FR-30, FR-20, FR-21 |
| (Lifecycle) | Active, Curing or Ready for Harvest; estimate maturity; check before removing | FR-12, FR-18, FR-25 |
| Batch History & Quality Check | Save readings, steps, inspection results, operator approval for every batch | FR-11, FR-24, FR-25, FR-26 |
| Compost Inventory & Marketplace | Record packaged compost; list batches; find buyers; track orders or reuse | FR-27 … FR-33 |
| Impact & User Access | Waste processed, compost produced, reused/sold; role-limited access | FR-34, FR-35, FR-40 … FR-43 |

## 3. Functional requirements

### 3.1 Device, sensing and data
| ID | Requirement | Pri | Acceptance (the proof) |
|---|---|---|---|
| FR-01 | Two physically separate bins: wet (composting) and dry (store only), colour-coded and labelled | P0 | Photo of the unit; dry bin has no path into the drum |
| FR-02 | Intake guidance on the lid: what goes in (peels, tea leaves, food scraps) and what doesn't (plastic, glass, metal) | P0 | Printed label on the prototype |
| FR-03 | Intake photo check: operator snaps the intake; vision flags plastic/glass/metal for removal (advisory) | P1 | Demo photo with a wrapper → flagged; operator confirms; event logged |
| FR-04 | ESP32 reads real sensors and sends timestamped readings to the backend over Wi-Fi (HTTP in prototype, MQTT in vision) | P0 | Live chart moves when the probe is warmed by hand |
| FR-05 | Core compost temperature from a waterproof DS18B20 (+ ambient DS18B20 for ΔT) | P0 | Two lines on the chart; 0 °C / ~100 °C water check recorded |
| FR-06 | Moisture from a capacitive sensor, calibrated to % (wet basis) | P0 | Calibration table from oven/microwave-dry samples in `data/calibration/` |
| FR-07 | Weight from load cell(s) + HX711: incoming waste and finished compost | P0 | Known 5 kg weight reads within ±2% |
| FR-08 | Every reading is signed by the unit (HMAC-SHA256 in prototype; ECDSA secure element in vision) with a strictly increasing sequence number; the server rejects or quarantines bad ones | P0 | Tampered reading → rejected and shown in "Quarantine" |
| FR-09 | Offline buffer: the unit keeps readings when Wi-Fi drops and sends them in order on reconnect | P1 | Pull the router for 5 min → no gap in the chart after reconnect |

### 3.2 Batches and lifecycle
| ID | Requirement | Pri | Acceptance |
|---|---|---|---|
| FR-10 | Unique batch ID (`CIQ-<society>-<unit>-<seq>`), with source (society/wing), waste type, start weight, collection date | P0 | New batch shows all five fields |
| FR-11 | Complete batch history: readings, stirs, sprays, dry-material additions, alerts, stage changes, inspections, approvals, final weight | P0 | Batch timeline shows every event type |
| FR-12 | Stages Active → Curing → Ready for Harvest (+ Harvested, Packaged, Quarantined); every transition timestamped with who and why | P0 | Transition without approval is refused |

### 3.3 Control: stirring and moisture
| ID | Requirement | Pri | Acceptance |
|---|---|---|---|
| FR-13 | Motorised stirring at configured intervals, adjusted by phase | P0 | Stir happens on schedule; event logged |
| FR-14 | "Stir due" alert to the operator; manual stir from the app | P0 | Alert appears; button triggers a stir |
| FR-15 | When too dry: recommend water in ml using `W = M(t − m)/(1 − t)`, capped; controlled spray | P0 | Recommendation shows formula and inputs |
| FR-16 | When too wet: recommend dry leaves in kg using `D = M(m − t)/(t − d)` and an extra stir for airflow | P0 | Recommendation shows formula |
| FR-17 | After any correction: settle, re-measure, log before/after as a correction outcome | P0 | Correction card shows before → after |
| FR-18 | Safety interlocks: lid switch, pump per-cycle and daily caps, motor stall cut-off, max runtime, e-stop, safe boot state | P0 | Interlock test sheet (HARDWARE.md §6) all pass on camera |

### 3.4 Intelligence (every output labelled as an estimate)
| ID | Requirement | Pri | Acceptance |
|---|---|---|---|
| FR-20 | Anomaly detection: sensor faults (85 °C/−127 °C sentinels, flat-line), stale/disconnected device, out-of-band temperature/moisture, impossible weight jumps | P0 | Each seeded fault in the simulator raises the right alert |
| FR-21 | Every alert suggests an action (stir, spray X ml, add Y kg dry leaves, inspect) | P0 | Alert card has an action |
| FR-22 | Maturity estimate: phase + days-to-ready range + reasons + model version; labelled "Estimate" | P0 | Estimate card on batch page; never says "ready" by itself |
| FR-23 | Compost output prediction (kg range) from intake weight and history; shown separately from measured weight | P1 | Predicted vs actual shown side by side after harvest |
| FR-24 | Explanations in plain words (EN; HI/MR for operator) for every recommendation and estimate | P0 (EN) / P1 (HI/MR) | Reason list on each card |

### 3.5 Quality, harvest, traceability
| ID | Requirement | Pri | Acceptance |
|---|---|---|---|
| FR-25 | Inspection record (checklist, photos, germination test) and operator approval required before Ready for Harvest and before listing | P0 | Can't list without an approved inspection |
| FR-26 | Batch Passport: hash-chained event log; public page by QR; in-browser "Verify" that recomputes the chain | P0 | Edit one event in the DB → Verify shows the break at that event |
| FR-27 | Final compost weight recorded on the load cell at harvest | P0 | Harvest event with measured kg |
| FR-28 | Quality grade from evidence only (A lab / B germination + inspection / C inspection only); no "certified" without a lab report | P0 | Grade badge with its evidence |

### 3.6 Inventory and marketplace
| ID | Requirement | Pri | Acceptance |
|---|---|---|---|
| FR-29 | Inventory ledger: packaged compost by bag code, batch, quantity; updated on packaging, reuse, sale, dispatch | P0 | Stock = sum of moves; no free-edit field |
| FR-30 | Unified dashboard: live readings, trends, connectivity, stages, stir schedule, moisture alerts, corrections, harvest readiness, inventory, marketplace activity | P0 | One society overview page with all of these |
| FR-31 | Listings of eligible batches with quantity, grade, maturity status, indicative price | P0 | Listing created from a harvested batch |
| FR-32 | Buyer matching + indicative price band with reasons | P0 | Top 3 buyers with reason codes |
| FR-33 | Orders: create, allocate stock, track status, delivery; internal reuse recorded as an order to "Society garden" | P0 | Order moves through statuses; stock drops |

### 3.7 Compliance, impact, access
| ID | Requirement | Pri | Acceptance |
|---|---|---|---|
| FR-34 | Impact: waste processed, compost produced, reused/sold (measured) | P0 | Impact page totals match passports |
| FR-35 | Environmental estimate (CO₂e avoided) labelled as estimate with method | P1 | Method note + source link |
| FR-36 | SWM 2026 compliance pack per society per period (PDF + CSV) | P1 | PDF downloads with totals and evidence links |
| FR-37 | Fleet console: many units across societies, health, last seen, faults | P1 (with simulated units) | 1 real + 5 simulated units on the map |
| FR-38 | Copilot: ask about a batch in plain language; answers only from data, numbers checked | P1 | "Why is batch 42 slow?" answers with cited readings |
| FR-39 | WhatsApp/SMS alerts to the operator | P2 | Roadmap |
| FR-40 | Role: Society Admin | P0 | Can list, export, manage users |
| FR-41 | Role: Processing Operator | P0 | Can act and approve; can't price or export |
| FR-42 | Role: Buyer | P0 | Sees listings + passports only |
| FR-43 | Role: Platform Admin | P0 | Sees fleet across societies |

## 4. Non-functional requirements
| ID | Requirement | Target (prototype / vision) |
|---|---|---|
| NFR-01 | Sensor to dashboard | ≤ 5 s / ≤ 2 s p95 |
| NFR-02 | Data integrity | 100% of stored readings signature-checked |
| NFR-03 | Safety | All interlocks pass the test sheet before every demo |
| NFR-04 | Honesty | Every estimate labelled; no predicted value shown as measured (automated test) |
| NFR-05 | Access control | Role checks on every API route + RLS policies; tested per role |
| NFR-06 | Accessibility | WCAG 2.2 AA; operator screens usable on a phone |
| NFR-07 | Performance | First-load JS on `/` ≤ 200 KB gzip; Lighthouse mobile ≥ 90 |
| NFR-08 | Cost | Public demo runs in fixture mode at ₹0; live LLM only behind a passcode |

## 5. Rubric map (judging line → our feature → our proof)
Judging (Terms page): innovation, problem understanding, technical feasibility, implementation, potential impact, presentation.
| Judging line | Feature that earns it | Proof we show |
|---|---|---|
| Problem understanding | SWM 2026 + BMC context; composting science (ΔT, moisture band, C:N, small-bin heat) | Slide 1 + the "why our estimate is a range" moment |
| Innovation | Batch Passport (signed, hash-chained, public verifier); closed-loop moisture with re-check; honest maturity ranges | Live tamper demo: edit an event, Verify breaks |
| Technical feasibility | Real ESP32 unit + BOM ≈ ₹5–8k; working app | Unit on the table; BOM slide |
| Implementation | Everything P0 in this PRD working end to end | 3-minute demo script (HACKATHON-PLAN §6) |
| Potential impact | 4,860 BWG societies in Mumbai; measured kg diverted | Impact page linked to passports |
| Presentation | One story: one batch from peel to sold bag | Deck + video |

## 6. Out of scope (said plainly)
Lab-grade compost certification (we attach lab reports; we don't certify) · direct filing on the CPCB portal (we produce the data) · carbon credits (estimate only) · per-flat tracking (wing level only by default) · payments in the prototype.
