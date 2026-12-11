---
doc: vision-architecture (production design, for the deck and judges)
status: filled
last_updated: 2026-12-11
---

# CompostIQ: full system architecture (the ambitious version)
### A trust and operations layer for decentralised composting: every kilo weighed, logged, signed and proven, from intake to the sold bag
**QUASAR 5.0 (VPPCOE&VA, Mumbai) · PS02 Waste Management · AI-Powered IoT-Enabled Smart Dustbin & Decentralized Organic Waste-to-Compost Platform**
Version 1.0 · 11 Dec 2026 · Team: _<team name>_

> **One-line pitch:** The bin is the cheap part. CompostIQ sells the proof. A housing society drops in kitchen waste; the unit weighs it, runs and corrects the compost on its own, and every reading and action goes into a signed, tamper-evident **Batch Passport**. That passport is what the society shows the BMC under the SWM Rules 2026, what a buyer scans on the bag before paying, and what an auditor can check without trusting us.

> **Design rule that runs through everything:** *Measure, don't claim.* A number shown as measured came from a sensor that signed it. An estimate (maturity, output, CO₂e) is labelled as an estimate, shows its reasons and its range, and is never shown as a physical result. A batch moves to harvest or sale only after a person inspects and approves it. The PS asks for exactly this ("must not present predicted measurements or maturity estimates as verified physical results"), and it is also the only honest way to build a compliance product.

**This file is the vision.** What we actually build for the prototype is `SYSTEM-ARCHITECTURE.md`. Hardware detail is in `HARDWARE.md`. Requirement IDs are in `02-PRODUCT/PRD.md`.

---

## Table of contents
1. [Problem statement and what it really demands](#1-problem-statement)
2. [The problem in depth: law, money, science](#2-the-problem-in-depth)
3. [Users and personas](#3-users-and-personas)
4. [Solution overview](#4-solution-overview)
5. [High-level architecture](#5-high-level-architecture)
6. [The physical unit and firmware](#6-the-physical-unit-and-firmware)
7. [Module deep-dive (frontend + backend)](#7-module-deep-dive)
8. [AI / ML architecture (real ML, not decoration)](#8-ai--ml-architecture)
9. [Trust layer: signed telemetry, Batch Passport, audit](#9-trust-layer)
10. [Data layer](#10-data-layer)
11. [Tech stack and why (multi-language, each where it is fastest)](#11-tech-stack)
12. [API and event design](#12-api-and-event-design)
13. [Security, privacy, safety](#13-security-privacy-safety)
14. [NFRs: scale, latency, reliability, offline](#14-nfrs)
15. [Observability and evaluation (outside checks)](#15-observability-and-evaluation)
16. [Deployment](#16-deployment)
17. [Integrations](#17-integrations)
18. [Business model and impact](#18-business-model-and-impact)
19. [Roadmap: one bin → one city](#19-roadmap)
20. [Risks and mitigations](#20-risks)
21. [The depth check (how a top professional would do this)](#21-the-depth-check)
22. [Glossary](#22-glossary)
23. [Sources](#23-sources)

---

## 1. Problem statement
Full text, word for word: `01-BUSINESS/source/PS02-VERBATIM.md`. The line that matters most, from the track page: **"The problem is not merely waste collection, but the absence of an integrated, measurable, and intelligent waste-to-compost lifecycle."**

**What the judges are really asking for: the demands hidden in the PS**

| # | Phrase in the PS | What it means in product terms | Where we cover it |
|---|---|---|---|
| D1 | "functional physical prototype with actual sensor data" | A real ESP32 unit with DS18B20, capacitive moisture and HX711 load cell, sending real readings. Not a simulator pretending | §6, M1, HARDWARE.md |
| D2 | "safe hardware operation", "safety interlocks and control limits" | Interlocks in firmware *and* hardware: lid switch, pump volume cap, motor stall cut-off, e-stop, watchdog, fuse | §6.3, §13.3 |
| D3 | "automated stirring … at suitable intervals", "alerts operators when stirring is due" | A firmware scheduler + server recommendations + operator alerts | M2, §6.2 |
| D4 | "recommends the required water quantity … rechecks moisture after mixing" | A closed control loop with a real formula, a settle delay, and a re-measure step logged as evidence | M3, §8.4 |
| D5 | "AI-assisted maturity estimation … clearly identified as estimates" | Grey-box maturity model with a confidence band and reason codes; UI labels it "Estimate" | §8.2 |
| D6 | "anomaly detection", "detecting disconnected devices, outdated readings, sensor faults" | Sensor-fault rules (DS18B20 85 °C/-127 °C sentinels, flat-line, out-of-range), staleness, robust statistics, fleet comparison | §8.3 |
| D7 | "unique ID … complete journey from waste intake to final harvest" | Batch IDs + an append-only, hash-chained event log + QR passport | §9, M5 |
| D8 | "Active, Curing, Ready for Harvest … operator approval before harvest" | A batch state machine where only a signed-in operator can make the last move | M4 |
| D9 | "quality or certification claims must be supported by appropriate evidence" | Quality grade derived from recorded tests; FCO lab results attached as files; no "certified" label without a lab report | M6 |
| D10 | "inventory … listings … recommend buyers and indicative prices … orders … internal reuse" | Inventory ledger + marketplace with explainable buyer matching and price bands | M7 |
| D11 | "role-based access for society administrators, processing operators, buyers, and platform administrators" | 4 roles, enforced server-side and in the database (row-level security) | M9, §13.1 |
| D12 | "report waste processed, compost produced … estimate … supported by recorded data" | Impact ledger computed from passports; CO₂e as a labelled estimate with its method | M8 |
| D13 | "one physical smart dustbin … clear path toward multiple units and housing societies" | Multi-tenant from day one: org → society → unit → batch; fleet console | §14, M10 |
| D14 (implied, the law) | Housing societies are "bulk waste generators" under SWM Rules 2026 | Compliance pack: the weighed, dated records a society needs for its annual return | M8, §2.1 |

### 1.1 What the organiser's PS video shows (44 s reel, "Powered by ATS")
Frames: `01-BUSINESS/source/ps02-video-frames.png`. Source file: `~/Downloads/QUASAR 5.0 - HACK THE SPACE…Problem Statement - Wa.mp4` (also on the organiser's Instagram).
- **Their picture of the unit:** a tall green cabinet with a 4-digit display, a horizontal **auger/screw stirrer**, a top **water spray**, and icons for **temperature, weight and moisture**. Our vision unit (§6) matches this shape; the prototype is a smaller version of it.
- **Their picture of the app:** a phone app with batch cards ("Batch 01 – Completed", "Batch 02 – Processing"), a ring showing **"Maturity Estimation 81% Ready"**, and a compost **marketplace** grid, then a societies-to-buyers network graphic. End card: *"CompostIQ is an end-to-end, IoT-driven decentralized waste management platform designed to optimize and automate the organic waste-to-compost lifecycle for residential housing societies."*
- **Where we go beyond it:** their mock shows maturity as a single "81%". The PS's own text says estimates must be labelled, explained and never shown as a measured result, so we show **"Estimate: ready in 9–14 days"** with reasons and a range. That's a good judge moment: we follow their written rules more strictly than their own mock does.

### 1.2 Who "ATS" probably is, and why it matters
`[ASSUMED, medium confidence]` **Aniruddha Telemetry Systems Pvt Ltd**, Mumbai (founded 2010, ~45 people): embedded electronics, GPS, IoT platforms with GSM connectivity, MES/AI for logistics and manufacturing; recruited on the VPPCOE&VA campus in June 2026 ([LinkedIn](https://linkedin.com/company/atsplmumbai), aniruddhagps.com). If that's right, a sponsor judge will look hard at **telemetry engineering**: how data gets out of a basement with no Wi-Fi, what happens offline, device health, firmware updates, data integrity. Our answers: §5.3 (offline buffer, signed readings), §6.1 (4G LTE Cat-1 option), §7 M10 (fleet health), §9 (integrity). Confirm with the PS contact (OPEN-QUESTIONS Q-11).

---

## 2. The problem in depth

### 2.1 The law changed on 1 April 2026
- **Solid Waste Management Rules, 2026** (MoEFCC, notified 27 Jan 2026, in force **1 Apr 2026**). A *bulk waste generator* is any building with ≥ 20,000 m² floor area, **or** ≥ 40,000 L/day water use, **or** ≥ 100 kg/day waste. **Residential societies are named explicitly.** ([CPCB SWM portal](https://swmp.cpcb.gov.in/en), [Gazette via MPCB](https://www.mpcb.gov.in/sites/default/files/SWM/SolidWasteManagementRule2026.pdf))
- Duties of a bulk waste generator (Rule 6): register on the central portal; process wet waste on site "in a decentralised manner through composting or biomethanation"; **new** bulk generators *must* set up on-site processing; existing ones that cannot must buy **Extended Bulk Waste Generator Responsibility (EBWR) certificates** from the local body; file **annual returns by 30 June** on the portal. Non-compliance draws "environmental compensation". ([India Code](https://indiacode.ecourtsindia.com/rules/solid-waste-management-rules-2026-4714d326/))
- Processing facility operators file **quarterly returns** (by the 15th of the next quarter) and annual returns in **Form III**, including "availability, quality and sale or use of organic manure or compost produced". (Rule 7(c), same source)
- **Mumbai:** BMC public notice, 21 May 2026, after a Supreme Court direction of 19 Feb 2026: about **4,860 societies** in Mumbai are bulk generators; register within 15 days; processing starts **1 Jun 2026** in S and N wards and spreads ward by ward; 350 junior supervisors trained to fine; BMC spends **₹812 per tonne** to process waste today. ([Hindustan Times, 22 May 2026](https://www.hindustantimes.com/cities/mumbai-news/big-housing-societies-must-process-their-own-waste-or-pay-fine-says-bmc-101779392820508.html))
- A compliance guide's advice to societies whose local body isn't issuing certificates yet: "keep weighed records and handover receipts". ([EarthReheal EBWGR explainer](https://earthreheal.com/ebwgr)) **That weighed record is our product.**

### 2.2 The money
| What | Number | Source |
|---|---|---|
| Society-scale composting machines (25–200 kg/day) | ₹1.2 L – ₹6 L capex | [Green Planet Solutions 2025 guide](https://thegreenplanetsolutions.com/blog/how-much-does-an-on-site-composting-machine-cost-complete-2025-buyer-guide/) |
| 250 kg/day organic waste converter for a society | ₹8–12 L | [Aakaar Green](https://www.aakaargreen.com/organic-waste-converter.php) |
| Monthly opex (power, consumables, operator, AMC) | ₹1,500 – ₹60,000+ per line item | Green Planet guide |
| DOSTBin community bins / IoT "Telemetry" bin | ₹22k–38k per bin / ₹18k + gateway | [DOSTBin pricing](https://dostbin.com/pricing/) |
| Our prototype unit bill of materials | ≈ ₹5–8k `[ASSUMED, see HARDWARE.md §3]` | robu.in, iotcart.in listings, Dec 2026 |
| Compost sale price to nurseries / farmers | `[UNKNOWN]` (OPEN-QUESTIONS Q-07) | to collect from 3 Mumbai nurseries |

The machines exist. What doesn't exist is **proof**: an operator log that a society can trust, a BMC officer can audit, and a buyer can scan.

### 2.3 The science (why it is hard to do well)
- **Temperature phases.** Mesophilic start → thermophilic (45–70 °C) → cooling (< 40 °C) → curing/maturation. Turn if it dips below 45 °C or goes above 65 °C. ([BC On-Farm Composting guide](https://www.rdos.bc.ca/assets/PUBLICWORKS/SolidWaste/Composting/BC-Agriculture-Composting-Guide.pdf))
- **Pathogen kill:** > 55 °C for at least 3 days in in-vessel systems (US EPA "PFRP"). ([US EPA Decision-Maker's Guide, Ch. 7](https://archive.epa.gov/epawaste/nonhaz/municipal/web/pdf/chapter7.pdf))
- **Moisture:** 50–60% ideal (EPA); 40–60% wet-basis (BC guide). Too wet → anaerobic, odour. Too dry → microbes stall.
- **C:N:** about 30:1 at the start; below 25:1 smells; finished compost 15–20:1. Kitchen waste is nitrogen-rich, so "browns" (dry leaves) must be added. (EPA)
- **Maturity has no single test.** EPA: "no single method has yet been identified as consistently reliable"; practitioners combine tests (C:N, respiration, germination bioassays…). This is why our maturity output is an *estimate with reasons*, checked against a germination test.
- **Small bins often never get hot.** A 20–30 L unit has little thermal mass, so it may stay mesophilic. Our model must handle "no thermophilic phase" batches honestly, and the vision unit adds insulation + an optional interlocked heater for a pasteurisation step. `[ASSUMED from composting practice; validate with our own batch]`
- **Indian quality standard for sale:** Fertiliser (Control) Order 1985, Schedule IV, city compost: moisture 15–25%, C:N < 20, pH 6.5–7.5, EC ≤ 4 dS/m, pathogens nil, heavy-metal caps (As 10, Cd 5, Cr 50, Cu 300, Hg 0.15, Ni 50, Pb 100, Zn 1000 mg/kg). ([FCO text, India Code](https://upload.indiacode.nic.in/showfile?actid=AC_DL_64_811_00001_00001_1547794056378&filename=fert_order_1985_.pdf&type=order), [CPHEEO advisory 2018](https://cdnbbsr.s3waas.gov.in/s38208974663db80265e9bfe7b222dcb18/uploads/2025/01/20250124333956128.pdf)). A 2026 GeM specification quoting "FCO as amended up to Oct 2024" lists pH 6.0–8.0, EC ≤ 6.0 and N+P+K ≥ 1.2% ([GeM spec](https://mkp.gem.gov.in/uploaded_documents/51/16/877/OrderItem/BoqDocument/2026/4/16/product_specifications_-cc_2026-04-16-17-12-29_ed9292f57a78004075896b844a0637a1.pdf)). **We store both versions with dates and flag the newer one as `verified:false` until we read the amendment itself (Q-06).** The FCO applies to compost "traded in packaged form for use in agriculture", so a society's internal reuse is outside it, but a marketplace sale may not be.

### 2.4 Why existing options fail
| Option | What it does | What it misses |
|---|---|---|
| Manual pits / bins (Daily Dump style) | Cheap composting | No data, no proof, depends on one caretaker |
| Organic waste converters (OWC machines) | Fast throughput with PLC + sensors | Data stays on the PLC panel; no batch identity, no buyer link, no audit trail; ₹ lakhs |
| DOSTBin app + Telemetry bin | Reminders, tips, sell compost to farmers, IoT fill data | Not a compliance-grade record; no signed data, no batch passport, no explainable maturity |
| BMC user-fee route | Pay BMC to process | Recurring cost; waste leaves the society; no compost value back |
| Generic IoT dashboards (ThingsBoard, Blynk) | Charts of readings | No composting logic, no batch lifecycle, no marketplace, no law-specific reports |

**Our wedge:** the record layer. Any bin, ours or a vendor's, can feed signed readings into a Batch Passport; the passport is what turns compost into compliance and into money.

---

## 3. Users and personas

| Persona | Who | Job to be done | Win condition |
|---|---|---|---|
| **P1: Sunita, society secretary (Society Admin)** | 300-flat society in Powai (S-ward), BMC notice on her desk | "Prove we process our wet waste, without hiring a consultant" | One-click annual-return pack; monthly WhatsApp summary to residents |
| **P2: Raju, housekeeping supervisor (Processing Operator)** | Feeds the unit, adds dry leaves, harvests | "Tell me what to do today, in Marathi or Hindi, and let me prove I did it" | A to-do list on his phone: "Add 1.2 kg dry leaves to Bin A", tap done, photo attached |
| **P3: Meera, nursery owner in Vikhroli (Buyer)** | Buys compost for potting mix | "Is this compost actually finished, and how much is there?" | Scan the QR on the bag → passport with temperature history, tests, approval |
| **P4: Platform Admin (us / a municipal partner)** | Runs the fleet | "Which units are failing, which societies are behind?" | Fleet map, device health, anomalies, firmware versions |
| **P5 (later): BMC ward officer / SPCB auditor** | Verifies returns | "Is this society's claim real?" | Read-only verifier link; checks the hash chain without our help |

---

## 4. Solution overview

### 4.1 The product in one picture
```mermaid
flowchart LR
    R["Residents<br/>wet waste in, dry waste separate"] --> U["CompostIQ unit<br/>ESP32 · DS18B20 · moisture · load cell<br/>stirrer · spray pump · interlocks"]
    U -- "signed readings + events" --> G["Ingest gateway<br/>verify signature · dedupe · store"]
    G --> P["Platform<br/>batches · control loop · AI · alerts"]
    P --> O["Operator app<br/>today's tasks · approve harvest"]
    P --> BP["BATCH PASSPORT<br/>hash-chained history · QR on the bag"]
    BP --> M["Marketplace<br/>listings · buyer match · orders · reuse"]
    BP --> C["Compliance pack<br/>SWM 2026 annual return data"]
    BP --> I["Impact ledger<br/>kg diverted · compost made · CO₂e estimate"]
    P --> F["Fleet console<br/>many units, many societies"]
```

### 4.2 Core modules
| Module | Name | One line |
|---|---|---|
| M1 | Device & Telemetry | Firmware, signed readings, offline buffer, OTA |
| M2 | Stirring scheduler | Interval + temperature-aware stirring, operator alerts, interlocked |
| M3 | Moisture control loop | Measure → recommend water or dry matter (with the formula) → act → settle → re-measure → log |
| M4 | Batch lifecycle | Unique ID, Active → Curing → Ready for Harvest → Harvested, with human approval gates |
| M5 | Batch Passport | Append-only hash-chained events, QR, public verifier |
| M6 | Quality & inspection | Inspection checklists, germination test, lab reports, quality grade |
| M7 | Inventory & marketplace | Packaging, stock ledger, listings, buyer matching, price bands, orders, internal reuse |
| M8 | Compliance & impact | SWM 2026 return data, quarterly operator returns, CO₂e estimate, resident reports |
| M9 | Identity & access | 4 roles + auditor, tenant isolation |
| M10 | Fleet console | Device health, firmware, anomalies across units and societies |
| M11 | Intelligence | Maturity estimator, anomaly detector, output predictor, contamination vision, copilot |

### 4.3 The demo journey (one batch, start to sale)
```mermaid
sequenceDiagram
    actor R as Resident
    actor O as Raju (operator)
    participant U as Unit (ESP32)
    participant G as Gateway
    participant P as Platform
    actor B as Meera (buyer)
    R->>U: Drops 3.4 kg peels + tea leaves (lid opens, intake weighed)
    U->>G: signed {weight_g: 3400, seq: 812, batch: CIQ-PWI-A-0042}
    O->>P: Photo of intake (contamination check: 1 plastic wrapper flagged)
    P-->>O: "Remove the wrapper, then confirm"
    loop every 60 s
        U->>G: signed {temp_c, moisture_raw, weight_g}
    end
    P-->>O: "Moisture 38% (target 55%). Spray 1.1 L. Stir 2 min."
    O->>P: Approve
    P->>U: command spray(1100 ml), stir(120 s)
    U->>U: Interlocks: lid closed ✓, pump cap ✓, motor current ✓
    U->>G: signed events spray_done, stir_done
    U->>G: after 10 min settle: moisture 53%
    P->>P: Maturity estimate: curing, ready in 9–14 days (estimate)
    O->>P: Inspection: dark, earthy smell, germination test 86% → approve harvest
    P->>P: Passport sealed (head hash), QR printed
    B->>P: Scans QR on the bag → passport + verify chain → orders 20 kg
```

---

## 5. High-level architecture

### 5.1 Layered view
```mermaid
flowchart TB
    subgraph L0["⓪ Edge: the unit"]
        FW["ESP32-S3 firmware (C++ / ESP-IDF)<br/>sensor drivers · safety state machine · scheduler<br/>signing (secure element) · ring buffer · OTA"]
        CAM["Intake camera (ESP32-S3-CAM)<br/>TinyML contamination check"]
    end
    subgraph L1["① Ingest"]
        MQ["MQTT broker (EMQX)<br/>mTLS per device · topics per society"]
        IG["Ingest gateway (Rust, axum + rumqttc)<br/>verify signature · seq/replay check · dedupe<br/>unit + calibration transform · fan-out"]
    end
    subgraph L2["② Core services (Go)"]
        BATCH["Batch service<br/>state machine · approvals"]
        CTRL["Control service<br/>stir scheduler · moisture loop · command queue"]
        LEDGER["Passport ledger<br/>hash chain · anchoring"]
        MKT["Marketplace + inventory"]
        NOTIF["Notifications<br/>WhatsApp · SMS · push"]
    end
    subgraph L3["③ Intelligence (Python)"]
        MAT["Maturity estimator<br/>grey-box kinetics + GBM survival + conformal bands"]
        ANO["Anomaly detector<br/>rules + robust z + fleet peer model"]
        OUT["Output predictor"]
        VIS["Contamination vision<br/>(phone photo + edge model)"]
        LLM["Copilot / explainer<br/>(LLM, tools only, cites data)"]
    end
    subgraph L4["④ Data"]
        PG[("Postgres (Neon) + TimescaleDB<br/>tenants · batches · events · readings hypertable")]
        OBJ[("Object storage<br/>photos · lab PDFs · firmware")]
        RED[("Redis / Valkey<br/>live state · rate limits · queues")]
    end
    subgraph L5["⑤ Experience"]
        WEB["Next.js web app<br/>admin · fleet · marketplace · passport"]
        PWA["Operator PWA (offline-first)<br/>Marathi / Hindi / English, voice"]
        WA["WhatsApp bot"]
        PUB["Public passport + verifier<br/>(QR target, no login)"]
    end
    FW --> MQ --> IG
    CAM --> MQ
    IG --> PG
    IG --> RED
    IG --> CTRL
    CTRL -- "commands" --> MQ
    BATCH & CTRL & LEDGER & MKT --> PG
    MAT & ANO & OUT --> PG
    VIS --> OBJ
    L5 --> L2
    L5 --> L3
    NOTIF --> WA
```

### 5.2 Why this shape
- **The device is the safety authority.** The server *recommends* and *requests*; the firmware decides if it is safe to run the motor or pump. A network fault or a bad command can never flood the bin or run the stirrer with the lid open.
- **Ingest is its own fast, small service** (Rust): it does one job (verify, dedupe, store) at memory-safe speed, so a firmware bug or a flood of devices can't take down the app.
- **Core logic in Go**: simple, fast, good concurrency for command queues and schedulers.
- **ML in Python**: where the libraries are (scikit-learn, LightGBM, lifelines, MAPIE, PyTorch for vision).
- **The web app is a client of the same APIs** the WhatsApp bot and the public verifier use. No secret back doors.

### 5.3 Reading flow (from sensor to screen in < 2 s)
```mermaid
flowchart LR
    S["Sensor read<br/>(every 60 s; 5 s while acting)"] --> F["Firmware filter<br/>median of 5 · sentinel check"]
    F --> SG["Sign<br/>ECDSA P-256 over canonical CBOR<br/>{unit, seq, ts, values, fw}"]
    SG --> BUF["Ring buffer in flash<br/>(survives Wi-Fi loss)"]
    BUF --> PUB["MQTT publish QoS 1"]
    PUB --> V{"Gateway: sig ok?<br/>seq > last? ts sane?"}
    V -- no --> Q["Quarantine + alert"]
    V -- yes --> CAL["Apply calibration<br/>(raw → % moisture, counts → g)"]
    CAL --> TS[("readings hypertable")]
    CAL --> LIVE["Redis live state → SSE to dashboards"]
    CAL --> RULES["Streaming rules<br/>(anomaly, staleness, setpoints)"]
```

---

## 6. The physical unit and firmware
Full parts list, wiring and calibration: `HARDWARE.md`. This section is the design intent.

### 6.1 The unit (vision version)
| Part | Choice | Why |
|---|---|---|
| Controller | ESP32-S3 (Wi-Fi + BLE, 8 MB flash) | Enough RAM for signing, buffering, and a small vision model on the camera variant |
| Wet / dry segregation | Two inlets: wet (sensors, composting drum) and dry (store only). Colour-coded green / blue lids per SWM practice | PS: "separate collection and storage of wet waste and dry waste" |
| Composting chamber | Insulated drum (EPS jacket) with a horizontal paddle shaft | Insulation is what lets a small bin reach thermophilic temperatures |
| Temperature | 2 × waterproof DS18B20 on one 1-Wire bus: core probe + ambient | The core-vs-ambient difference (ΔT) is the real signal of microbial heat |
| Moisture | Capacitive soil-moisture sensor v2.0, potted electronics, in a perforated sleeve, calibrated per feedstock | Capacitive does not corrode like resistive probes; needs calibration against oven-dry tests |
| Weight | 4 × 50 kg half-bridge load cells in a full bridge under the drum + HX711 (24-bit) | Measures intake and final harvest weight; one platform, one bridge |
| Stirring | 12 V worm-gear DC motor (self-locking, high torque) + motor driver + INA219 current sensor | Current sensing detects a jam (stall) and stops the motor |
| Spray | 12 V diaphragm pump from a 5 L tank, flow calibrated in ml/s, plus a float switch in the tank | Dry-run protection; volume is time × calibrated flow |
| Gas (vision) | Ammonia/H₂S or MQ-series sensor + SCD4x CO₂ | Odour early warning; CO₂ as a respiration proxy for maturity |
| Safety | Lid reed switch, physical e-stop in series with the motor supply, inline fuse, IP54 box, hardware watchdog | Safety must hold even if software crashes |
| Identity | ATECC608B secure element (private key never leaves the chip) | Each reading is signed by this exact unit |
| Power | 12 V 5 A adapter + buck to 5 V/3.3 V; optional solar + LiFePO₄ for societies without a plug point | |
| Connectivity | Wi-Fi first; **4G LTE Cat-1 modem (SIMCom A7670-class) as an option** for bins in basements or compost yards with no Wi-Fi | Society waste areas are often in basements; telemetry has to get out without the society's Wi-Fi password |
| Removable tray | Bottom drawer for finished compost | PS essential requirement |

### 6.2 Firmware architecture
```mermaid
flowchart TB
    subgraph Tasks["FreeRTOS tasks (ESP-IDF, C++)"]
        T1["sensor_task<br/>1-Wire · ADC · HX711 · INA219"]
        T2["safety_task (highest priority)<br/>interlock evaluation every 50 ms"]
        T3["actuator_task<br/>motor + pump, only via safety gate"]
        T4["scheduler_task<br/>stir intervals · local fallback rules"]
        T5["comms_task<br/>MQTT · buffer drain · command intake"]
        T6["ota_task<br/>signed firmware, A/B partitions, rollback"]
    end
    T1 --> Q1[("reading queue")]
    Q1 --> T5
    T5 -- "commands" --> Q2[("command queue")]
    Q2 --> T3
    T4 --> Q2
    T2 -- "permit / deny" --> T3
```

**Safety state machine (the heart of "safe hardware operation")**
```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Stirring: stir cmd AND lid closed AND e-stop released AND I_motor ok
    Stirring --> Idle: duration done
    Stirring --> Fault: lid opened OR I_motor > stall threshold for 300 ms OR runtime > max
    Idle --> Spraying: spray cmd AND volume ≤ per-cycle cap AND daily total ≤ cap AND tank float ok AND moisture < upper limit
    Spraying --> Idle: volume reached
    Spraying --> Fault: float switch low OR runtime > volume/flow × 1.2
    Fault --> Idle: operator reset on device or app (logged, signed)
    Idle --> Locked: e-stop pressed
    Locked --> Idle: e-stop released + reset
```
- Every transition is an event, signed and buffered, so the passport shows *why* a stir was skipped.
- **Local fallback rules** (firmware): if Wi-Fi is down for > 6 h, stir on the default interval and never spray. The device never makes moisture decisions offline, because overwatering is the failure that ruins a batch.

### 6.3 Interlock table (each one has a test)
| ID | Hazard | Interlock | Test |
|---|---|---|---|
| S-1 | Stirrer runs with lid open (hands) | Reed switch; motor gate false when lid open; e-stop cuts motor power in hardware | Open lid mid-stir → motor stops < 100 ms |
| S-2 | Motor jams, overheats | INA219 current > threshold for 300 ms → stop, fault | Block paddle → fault event |
| S-3 | Overwatering → anaerobic, odour, leachate | Per-cycle cap (e.g. 1.5 L), daily cap, upper moisture limit, runtime guard | Command 5 L → device refuses, logs `spray_refused` |
| S-4 | Pump dry run | Tank float switch | Empty tank → no spray, alert |
| S-5 | Firmware hang with an actuator on | Hardware watchdog resets MCU; actuators default OFF on boot | Force hang → actuators off |
| S-6 | Electrical short / water ingress | Fuse, IP54 box, drip loop on cables, low-voltage DC only near waste | Visual inspection checklist |
| S-7 | Fire risk in hot, dry compost | > 70 °C and moisture < 40% → alert + forced small spray only after operator confirms | Simulated reading → alert |

---

## 7. Module deep-dive

### M1: Device & Telemetry
- **Backend:** devices are provisioned with a public key (from the secure element) and a society/unit binding. The gateway rejects any reading whose signature, sequence number or timestamp window fails, and **quarantines** it (not silently dropped) so tampering is visible.
- **Calibration as data:** `calibrations(unit_id, sensor, model, params, valid_from, method, evidence_file)`. Raw values are stored forever; calibrated values are derived and can be recomputed when calibration improves. *Raw first* is what an auditor wants.
- **Frontend:** Unit page with live gauges (temperature core vs ambient, moisture %, weight), connectivity badge (last seen), firmware version, fault history.

### M2: Stirring scheduler
- **Rule:** base interval (e.g. every 8 h) adjusted by phase: more often in the thermophilic phase or when the core goes above 65 °C (to cool) or moisture is high (to aerate), less often when curing. Parameters live in `control_profiles` per unit.
- **Alerts:** "Stir due" to the operator if the unit has no motor or is in manual mode; auto-stir when configured.
- **Frontend:** a 7-day stir timeline with each stir as a dot, coloured by who/what triggered it (schedule, recommendation, manual).

### M3: Moisture control loop (closed loop, with a real formula)
```mermaid
flowchart LR
    M["Measure moisture m<br/>(calibrated, wet basis)"] --> D{"m vs target band<br/>(t_low..t_high)"}
    D -- "too dry" --> W["Water to add<br/>W = M·(t − m)/(1 − t)"]
    D -- "too wet" --> DM["Dry matter to add<br/>D = M·(m − t)/(t − d)"]
    D -- "in band" --> OK["No action"]
    W --> CAP["Cap by per-cycle + daily limit"]
    CAP --> A["Operator approves (or auto if enabled)"]
    DM --> A2["Operator adds browns, logs weight"]
    A --> ACT["Spray → stir 2 min"]
    A2 --> ACT2["Stir 2 min"]
    ACT & ACT2 --> S["Settle 10 min"]
    S --> R["Re-measure → log 'correction outcome'"]
    R --> E{"improved?"}
    E -- no, twice --> INS["Request operator inspection"]
```
- `M` = current wet mass in kg (from the load cell), `m` = current moisture fraction, `t` = target fraction (default 0.55), `d` = moisture fraction of the dry material (dry leaves ≈ 0.10–0.15, `[ASSUMED]`, measured once).
- Derivation (for the deck's judge Q&A): after adding water W, `(m·M + W)/(M + W) = t` → `W = M(t − m)/(1 − t)`. After adding dry matter D: `(m·M + d·D)/(M + D) = t` → `D = M(m − t)/(t − d)`.
- Every loop run is stored as a `correction` with before, action, after: this is the PS's "reassesses moisture after corrective actions" made into evidence.

### M4: Batch lifecycle
```mermaid
stateDiagram-v2
    [*] --> Open: first intake after previous batch sealed
    Open --> Active: intake closed (target mass reached or 7 days)
    Active --> Curing: phase detector says cooling + stable (operator confirms)
    Curing --> ReadyForHarvest: maturity estimate ≥ threshold AND inspection passed AND operator approves
    ReadyForHarvest --> Harvested: tray removed, final weight recorded
    Harvested --> Packaged: bags created, each bag gets a child code
    Packaged --> [*]
    Active --> Quarantined: contamination or anomaly confirmed
    Curing --> Quarantined
    Quarantined --> Active: corrective action + approval
```
- **ID format:** `CIQ-<society>-<unit>-<seq>` (e.g. `CIQ-PWI-A-0042`) plus a ULID internally. Bags: `CIQ-PWI-A-0042-B07`.
- **Human gates:** Curing and Ready for Harvest need an operator; Packaged → listed needs a society admin. All gates are signed events in the passport.
- **Frontend:** batch board (kanban by stage), batch detail with the temperature fingerprint chart, events timeline, approvals.

### M5: Batch Passport
See §9. Public page `/p/<batch-code>`: the story of the batch (where, how much in, how hot, how long, every correction, who approved), and a **Verify** button that recomputes the hash chain in the browser.

### M6: Quality & inspection
- Inspection checklist (colour, odour, texture, visible contaminants, temperature stable near ambient for ≥ 48 h), **germination test** (cress/radish seeds in compost extract vs water; germination index), optional lab report upload (FCO parameters).
- **Quality grade** is computed from evidence present, never from the model alone: `A` = lab report meets FCO; `B` = germination test pass + inspection pass; `C` = inspection only (internal reuse only). The UI never says "certified" without an attached lab report.

### M7: Inventory & marketplace
- **Inventory ledger** (double-entry style): `+harvest`, `−packaged loss`, `−reuse`, `−sold`, `−dispatch`; stock is the sum, never an editable number.
- **Listings** inherit passport data: quantity, grade, maturity status, location.
- **Buyer matching:** score = w₁·distance⁻¹ + w₂·quantity fit + w₃·grade fit + w₄·past reliability; shown with reason codes ("4.2 km away · wants 15–30 kg · accepts grade B").
- **Indicative price band:** base price per grade × quantity factor, from observed local prices (Q-07). Labelled "indicative".
- **Orders:** created → confirmed → packed → dispatched → delivered; internal reuse is an order with buyer = "society garden".

### M8: Compliance & impact
- **SWM 2026 pack:** per society per period: wet waste received (kg, from intake weights), processed, compost produced, compost reused/sold, unit uptime, evidence links. Export as PDF + CSV in the fields the portal asks for (format to be confirmed against the CPCB portal, Q-05).
- **Impact ledger:** waste diverted (measured), compost produced (measured), CO₂e avoided (**estimate**, method shown: IPCC composting emission factor 4 g CH₄/kg wet waste for project emissions as used in CDM AMS-III.F, landfill baseline from the Gold Standard decentralised-processing methodology; Q-08 to fix the baseline factor).
- **Resident report:** monthly WhatsApp: "Your wing sent 412 kg of wet waste; 61 kg of compost went to the society garden."

### M9: Identity & access
| Role | Can | Cannot |
|---|---|---|
| Society Admin | Manage society, users, view everything in the society, list compost, export compliance | Touch firmware, other societies |
| Processing Operator | See tasks, log actions, inspect, approve stage moves, run corrections | Change prices, export compliance, see buyer contacts |
| Buyer | Browse listings, see passports, order, rate | See operator details, internal telemetry beyond the passport |
| Platform Admin | Fleet, firmware, devices, all tenants (audited) | Edit passport events (no one can) |
| Auditor (vision) | Read-only, time-boxed link to a society's records | Anything else |

### M10: Fleet console
Map of units, health score per unit (uptime, data freshness, sensor faults, correction success rate), firmware rollout status, cross-society anomaly view ("Bin C in Ghatkopar is 12 °C colder than peers at the same stage").

### M11: Intelligence
See §8.

---

## 8. AI / ML architecture
**The rule:** models estimate; sensors measure; people approve. Every model output carries `kind: "estimate"`, a range, reason codes and the model version.

### 8.1 Model map
| Need (PS) | Model | Input | Output | Ground truth (outside check) |
|---|---|---|---|---|
| Maturity estimation | Grey-box kinetics + gradient-boosted survival model + conformal bands | temperature curve, ΔT, moisture, stir/spray history, days, mass loss, feedstock mix | P(ready by day d), days-to-ready range, phase | Germination index test, inspection, lab C:N when available |
| Phase detection | Rule-based change-point on smoothed ΔT | core & ambient temperature | Mesophilic / thermophilic / cooling / curing | Operator confirmation |
| Anomaly detection | Rules + robust z-score (median/MAD) + fleet peer model | each reading + peers at same phase | anomaly type + severity | Operator label (true/false alarm) |
| Output prediction | Mass-balance + regression on mass loss | intake mass, moisture, days | expected compost kg range | Harvest weight on the load cell |
| Contamination | Object detection (phone photo; later on-edge) | intake photo | plastic / glass / metal boxes | Operator confirms/rejects |
| Copilot | LLM with tools only | user question + batch data | plain-language answer with data citations | Numbers re-checked against tool output |

### 8.2 Maturity estimator (the core ML)
1. **Physics prior (grey-box).** First-order decay of biodegradable volatile solids with a temperature-dependent rate, the classic compost-engineering form (Haug, *The Practical Handbook of Compost Engineering*): `dB/dt = −k(T)·B`, with `k(T) = k₂₀·[1.066^(T−20) − 1.21^(T−60)]` `[constants from Haug, re-check against the book before quoting them on a slide]`. Integrating the measured core temperature gives an expected fraction degraded at any time. This works with **zero training data**, which is our situation on day 1.
2. **Per-batch calibration.** Fit `k₂₀` online from observed mass loss (load cell) and ΔT decay, with a Bayesian update (prior from literature, likelihood from this batch). Each new reading tightens the estimate.
3. **Fleet model (once data exists).** A survival model for "time to ready" (LightGBM with a survival objective, or a Cox model in `lifelines`), with features: cumulative thermal time above 40/55 °C, peak temperature, days since peak, cooling slope, moisture variance, stir count, mass loss %, feedstock share of tea leaves/peels, ambient season. *Survival analysis* fits because many batches are "not ready yet" when we look (censored data), and ordinary regression would throw that information away.
4. **Honest ranges.** Split-conformal prediction (MAPIE) turns point predictions into ranges with a guaranteed coverage rate on held-out batches ("ready in 9–14 days, 80% interval").
5. **Explain.** Reason codes from the model's top contributions (SHAP values for the GBM; for the grey-box, plain terms: "spent 4.1 days above 55 °C", "temperature within 3 °C of ambient for 52 h").
6. **Gate.** The estimate can *suggest* Ready for Harvest; only an operator with a passing inspection can *set* it.

### 8.3 Anomaly detection
| Layer | Catches | Method |
|---|---|---|
| Sensor faults | DS18B20 returns 85.0 °C (power-on reset value) or −127 °C (disconnected); ADC stuck at 0/4095; HX711 saturation | Hard rules on known sentinel values |
| Staleness | No reading for > 3 intervals; clock drift | Last-seen watchdog per unit |
| Physical impossibility | Weight jumps not matched by a lid-open event; moisture moves 20 points without a spray | Event-consistency rules |
| Process anomalies | Temperature dropping in the active phase (too wet / too dry / C:N off); core > 70 °C | Robust z-score of ΔT vs the batch's own recent median (MAD), phase-aware thresholds |
| Fleet anomalies | One unit behaves unlike peers at the same phase and season | Peer model: quantile regression of ΔT by phase-day; flag outside the 5–95% band |
Each anomaly maps to a recommendation (stir, spray, add browns, inspect) and is logged with the operator's verdict, which becomes labelled data.

### 8.4 Control intelligence
- Formula-based recommendations (M3) first; a learned policy later only with human approval. We do not let a model run a pump on its own.
- **Contextual bandit (later):** pick among safe actions (stir now / add browns / wait) to maximise "back in band within 2 h", only inside the interlock envelope. Logged propensities for offline evaluation.

### 8.5 Contamination vision
- **Training data:** TACO (Trash Annotations in Context, open dataset of litter photos) + our own labelled intake photos.
- **Model:** YOLO-class detector, small variant; on the phone/server first; quantised for ESP32-S3-CAM later.
- **Use:** advisory: "We see what looks like a plastic wrapper." The operator confirms. False positives cost a few seconds; false negatives are caught at inspection.

### 8.6 Copilot / explainer
- LLM with tool calls only (`get_batch`, `get_readings`, `get_recommendation`, `explain_estimate`). Answers in English, Hindi or Marathi for the operator. Every number in an answer must appear in a tool result (numeric verifier strips anything else). It never changes state; actions go through the normal approval flow.

### 8.7 ML ops
- Training data = the passport events (they are already clean, timestamped and labelled by human approvals).
- Model registry with versions; every estimate stores `model_version`; shadow mode before a new model shows numbers to operators.
- Eval in CI: maturity interval coverage on held-out batches; anomaly precision/recall on labelled alarms.

---

## 9. Trust layer

### 9.1 Signed telemetry
- Each unit holds a private key in its secure element. A reading is `CBOR{unit_id, seq, ts, values, fw_version}`; the unit signs it (ECDSA P-256). The gateway verifies with the registered public key.
- `seq` strictly increases per unit (replay protection). Timestamps must be within a window of server time (or flagged).
- **What this proves:** the reading came from that unit's chip and wasn't edited in transit or in our database. **What it doesn't prove:** that the sensor sat in the compost and not in a cup of water. That's why inspections, photos, germination tests and physical consistency checks (weight vs intake events) exist.

### 9.2 The Batch Passport (hash chain)
```mermaid
flowchart LR
    E1["#1 batch_opened<br/>prev: 000…<br/>hash h1"] --> E2["#2 intake 3.4 kg (signed by unit)<br/>prev: h1 → h2"]
    E2 --> E3["#3 spray 1.1 L + stir 120 s<br/>prev: h2 → h3"]
    E3 --> E4["… readings rolled up hourly<br/>(Merkle root of that hour's readings)"]
    E4 --> E5["#n operator approval<br/>(signed by user key) → hn"]
    E5 --> SEAL["Seal: head hash hn<br/>anchored daily"]
```
- `hash_i = SHA-256(canonical_json(event_i) ‖ hash_{i−1})`. Events are append-only (database trigger refuses UPDATE/DELETE; corrections are new events that reference old ones).
- Raw readings are too many for the chain, so each hour's readings become a **Merkle root** event; any single reading can be proven to be in it with a short Merkle path.
- **Anchoring:** the day's head hashes for all societies are combined into one root and timestamped with OpenTimestamps (anchored in Bitcoin, free) or an RFC 3161 timestamp authority. After that, even we can't rewrite history without it showing.
- **Public verifier:** the passport page downloads the events and recomputes the chain in the browser (WebCrypto SHA-256). If any event was changed, the chain breaks at that event and the page says so.
- **Data model borrowed from food traceability:** passport events follow the shape of GS1 EPCIS 2.0 events (what, when, where, why, how), so a retailer or certifier who already reads EPCIS can read ours.

### 9.3 Audit trail
Separate from the passport: every user action and data access (who viewed what, who exported) in `audit_log`, append-only. The PS asks for logged operator actions; DPDP asks for accountability on personal data.

---

## 10. Data layer

### 10.1 Core schema (simplified)
```text
orgs(id, name, kind[platform|operator_company|society])
societies(id, org_id, name, ward, city, address, geo, bwg_status, portal_reg_no)
units(id, society_id, code, model, public_key, fw_version, status, installed_at)
calibrations(id, unit_id, sensor, params jsonb, method, evidence_file_id, valid_from)
readings(time, unit_id, seq, temp_core_c, temp_amb_c, moisture_raw, moisture_pct, weight_g, motor_ma, sig, verified)  -- hypertable
batches(id, code, unit_id, society_id, stage, opened_at, sealed_at, start_mass_g, feedstock jsonb, head_hash)
batch_events(id, batch_id, seq, type, payload jsonb, actor_kind[unit|user|system], actor_id, sig, prev_hash, hash, created_at)  -- append-only
commands(id, unit_id, kind[stir|spray], params, requested_by, status, refused_reason, created_at, acked_at)
corrections(id, batch_id, before jsonb, action jsonb, after jsonb, outcome)
inspections(id, batch_id, by_user, checklist jsonb, germination_index, photos[], result)
lab_reports(id, batch_id, lab_name, file_id, params jsonb, meets_fco bool)
estimates(id, batch_id, kind[maturity|output], value jsonb, range jsonb, reasons jsonb, model_version, created_at)
anomalies(id, unit_id, batch_id, type, severity, detected_at, verdict, verdict_by)
inventory_moves(id, society_id, batch_id, bag_code, kind, qty_g, ref_order_id, created_at)
listings(id, society_id, batch_id, qty_g, grade, price_band jsonb, status)
buyers(id, org_id, name, geo, needs jsonb, reliability)
orders(id, listing_id, buyer_id, qty_g, status, price, created_at)
compliance_periods(id, society_id, period, totals jsonb, file_ids[], filed_at)
users(id, name, phone, lang) · memberships(user_id, org_id, society_id, role)
audit_log(id, actor_id, action, target, at, ip)
anchors(id, day, root_hash, proof, method)
```

### 10.2 Storage choices
- **Postgres (Neon) with TimescaleDB** for readings: Neon supports `timescaledb` (Apache-2 features only; no compression) ([Neon docs](https://neon.com/docs/extensions/timescaledb)). Hypertable on `readings`, continuous aggregates for hourly/daily rollups, `drop_chunks` retention on raw data after N months (rollups and Merkle roots kept forever).
- **Row-level security** on every tenant table (`society_id` / `org_id` from the session).
- **Object storage** for photos, lab PDFs, firmware images (S3-compatible; signed URLs).
- **Redis/Valkey** for live unit state (last reading, online/offline), rate limits, job queues.

---

## 11. Tech stack
Each language where it is fastest or safest. The prototype uses a much smaller subset (see `SYSTEM-ARCHITECTURE.md §5`).

| Layer | Choice | Why this, not the alternative |
|---|---|---|
| Firmware | **C++ on ESP-IDF** (FreeRTOS tasks), PlatformIO build | Real-time safety task, A/B OTA, secure boot + flash encryption; Arduino-only would hide too much |
| Device identity | ATECC608B + Espressif secure boot v2 | Key can't be copied off the board |
| Transport | **MQTT v5 over TLS** (EMQX broker), QoS 1; HTTPS fallback | Light on the radio, retained "last will" gives instant offline detection |
| Ingest gateway | **Rust** (axum, tokio, rumqttc, p256, ciborium) | Memory-safe, very fast signature verification and parsing; one small binary |
| Core services | **Go** (chi, pgx, river job queue) | Simple concurrency for schedulers and command queues |
| ML | **Python 3.12** (FastAPI, scikit-learn, LightGBM, lifelines, MAPIE, SHAP, PyTorch/Ultralytics for vision) | Where the libraries live |
| Web | **Next.js (App Router) + TypeScript**, Tailwind v4, shadcn/ui restyled, Motion | Server components, one deploy target, strong ecosystem |
| Operator app | PWA (same codebase) with offline queue (IndexedDB), Web Speech for voice notes | No app store, works on cheap Android phones |
| Messaging | WhatsApp Business Cloud API, SMS fallback | Where operators and secretaries already are |
| Database | **Neon Postgres + TimescaleDB**, Drizzle ORM (TS) / pgx (Go) | Branching for safe migrations; serverless; relational + time series in one place |
| Cache / queue | Valkey (Redis-compatible) | Live state, rate limits |
| Auth | Neon Auth (Better Auth) with phone OTP; RLS in Postgres | Roles enforced twice: API and database |
| Anchoring | OpenTimestamps / RFC 3161 TSA | Free, public, verifiable without us |
| Observability | OpenTelemetry → Grafana stack; Sentry; Langfuse for LLM traces | Device-to-dashboard traces |
| CI/CD | GitHub Actions: firmware build + unit tests (host), Rust/Go/TS tests, ML eval gate | A model that gets worse can't ship |
| Hosting | Vercel (web), Fly.io/Render (Rust + Go + Python), Neon (DB), EMQX Cloud; production in an India region | Data stays in India (DPDP) |

---

## 12. API and event design

### 12.1 Device topics (MQTT)
| Topic | Direction | Payload |
|---|---|---|
| `ciq/{society}/{unit}/r` | unit → cloud | signed reading (CBOR) |
| `ciq/{society}/{unit}/e` | unit → cloud | signed event (stir_done, spray_refused, fault, lid_open…) |
| `ciq/{society}/{unit}/cmd` | cloud → unit | command {id, kind, params, expires_at} |
| `ciq/{society}/{unit}/ack` | unit → cloud | signed ack {cmd_id, accepted, reason} |
| `ciq/{society}/{unit}/status` | broker LWT | online/offline |

### 12.2 REST (public API, versioned)
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/v1/units/{id}/live` (SSE) | Live readings + state |
| GET | `/v1/batches?society=&stage=` | Batch board |
| GET | `/v1/batches/{id}` | Batch detail + latest estimate |
| POST | `/v1/batches/{id}/transition` | `{to, inspection_id?}` → state change (role-checked) |
| POST | `/v1/units/{id}/commands` | `{kind:"spray", ml:1100}` → queued; device may refuse |
| POST | `/v1/batches/{id}/corrections/recommend` | → `{action, quantity, formula, inputs}` |
| POST | `/v1/inspections` | checklist + photos + germination test |
| GET | `/v1/passports/{code}` | Public passport JSON (no login) |
| GET | `/v1/passports/{code}/events` | Events for client-side verification |
| POST | `/v1/intake-photos` | Photo → contamination findings |
| GET/POST | `/v1/listings`, `/v1/orders` | Marketplace |
| GET | `/v1/societies/{id}/compliance?period=2026-27` | Totals + PDF/CSV |
| GET | `/v1/impact?scope=society\|city` | Impact ledger |

**Estimate response (shape every model uses):**
```json
{
  "kind": "estimate",
  "what": "maturity",
  "batch": "CIQ-PWI-A-0042",
  "value": { "phase": "curing", "p_ready_by": { "7d": 0.31, "14d": 0.84 } },
  "range": { "days_to_ready": [9, 14], "coverage": 0.8 },
  "reasons": [
    "Spent 4.1 days above 55 °C",
    "Core within 3 °C of ambient for the last 52 h",
    "Mass down 38% since intake closed"
  ],
  "model_version": "maturity-greybox-0.3",
  "note": "Estimate. Harvest needs an inspection and operator approval."
}
```

---

## 13. Security, privacy, safety

### 13.1 Security
- Device: secure boot, flash encryption, signed OTA, per-device keys, mTLS to the broker, topic ACLs (a unit can publish only its own topics).
- Cloud: TLS 1.3; secrets in a vault; least-privilege service roles; RLS per tenant; rate limits on public passport endpoints.
- Uploaded photos and PDFs are untrusted: type/size checks, virus scan, never executed; text extracted from them is data, never instructions to the LLM.
- Append-only tables protected by triggers *and* by a role that has no UPDATE/DELETE grant.

### 13.2 Privacy (DPDP Act 2023)
- Personal data is small: operator and buyer names and phone numbers. Residents are tracked at wing level, not per flat, by default (per-flat only with society consent).
- Consent at signup, purpose limitation, data export and deletion on request (passport events reference a user ID; deleting a user replaces the name with "Operator #12", the chain stays valid because the name isn't in the hashed payload).

### 13.3 Physical safety
Interlocks in §6.3; low-voltage DC only near the waste; e-stop; operating instructions on the lid; a safety checklist before each demo.

---

## 14. NFRs
| ID | Requirement | Target |
|---|---|---|
| NFR-01 | Sensor to dashboard latency | p95 < 2 s |
| NFR-02 | Offline tolerance at the unit | 72 h of readings buffered in flash, drained in order on reconnect |
| NFR-03 | Data integrity | 100% of readings signature-checked; tampered rows detectable by the public verifier |
| NFR-04 | Scale (design point) | 10,000 units × 1 reading/min ≈ 170 writes/s sustained; ingest sized for 10× bursts |
| NFR-05 | Availability | 99.5% for cloud; the unit stays safe with zero cloud |
| NFR-06 | Accessibility | WCAG 2.2 AA; operator app usable on a ₹8,000 Android phone on 4G, in Marathi/Hindi |
| NFR-07 | Estimate honesty | 80% intervals contain the true value ≥ 80% of the time on held-out batches |
| NFR-08 | Cost | < ₹50/unit/month cloud cost at 1,000 units `[ASSUMED, to model]` |

---

## 15. Observability and evaluation
**Outside checks: things other than us that show the result is right** (the depth prompt's line 4):
| Claim | Outside check |
|---|---|
| Moisture % is right | Oven/microwave dry-weight test on a sample (weigh, dry, weigh) → calibration curve; repeat monthly |
| Temperature is right | Second probe / kitchen thermometer cross-check; ice-water (0 °C) and boiling-water (≈100 °C) two-point check |
| Weight is right | Known weights (5 kg, 10 kg) before and after the demo |
| Compost is mature | Germination index test with cress/radish seeds; FCO lab test on one sample |
| Data wasn't edited | The public verifier + daily anchor |
| Maturity model is honest | Interval coverage on held-out batches; every estimate compared with the inspection result later |
| Anomalies are useful | Operator verdict on each alarm → precision/recall |
Dashboards: unit uptime, data freshness, signature failures, correction success rate, estimate coverage, alarm precision.

---

## 16. Deployment
```mermaid
flowchart LR
    U["Units (ESP32)"] -- "MQTT/TLS" --> E["EMQX Cloud"]
    E --> RG["Rust ingest (Fly.io, 2 instances)"]
    RG --> N[("Neon Postgres + TimescaleDB")]
    RG --> V[("Valkey")]
    GO["Go core services"] --> N
    PY["Python ML (batch + API)"] --> N
    W["Next.js on Vercel"] --> GO
    W --> PY
    W --> N
    GO --> WA["WhatsApp Cloud API"]
    CRON["Daily anchor job"] --> OTS["OpenTimestamps"]
```
Production path: India region for all data stores; Neon branches per pull request for safe migrations.

---

## 17. Integrations
- **CPCB centralised SWM portal** (swmp.cpcb.gov.in): export the society's figures in the portal's format; direct API when one is published.
- **BMC ward offices:** read-only verifier links for officers.
- **WhatsApp Business:** operator tasks, alerts, resident monthly reports.
- **Payments (marketplace):** UPI payment links; an order is "paid" only on the gateway's webhook.
- **Other vendors' machines:** a small "CompostIQ inside" bridge (Modbus/RS-485 or MQTT) so existing OWC machines can feed the passport. This is how we scale without selling every bin.

---

## 18. Business model and impact

### 18.1 Business model
| Stream | Who pays | Price idea `[ASSUMED, to validate]` |
|---|---|---|
| Unit + install | Society (one-time) | Society-scale unit well under OWC prices; our BOM ≈ ₹5–8k at prototype scale |
| Compliance subscription | Society | ₹1,500–3,000/month: passport, compliance pack, alerts, resident reports |
| "CompostIQ inside" | OWC vendors / facility operators | Per-unit licence to put their machines on the passport |
| Marketplace fee | Buyer-side commission | small % per order |
| Municipal dashboard | Local bodies | Annual licence for ward-level verification and planning |

**Value anchor for the society:** BMC's processing cost is ₹812/t, and the user fee and penalties for non-compliant societies are still being set. Our pitch isn't "cheaper than BMC"; it is "keep your compost, prove compliance, and earn from what you make".

### 18.2 Impact (targets, not claims)
- Per 300-flat society: wet waste processed and diverted from landfill, measured to the gram.
- City scale: 4,860 bulk-generator societies in Mumbai alone (BMC estimate).
- Every number on the impact page links to the passports it came from.

---

## 19. Roadmap
| Phase | When | Scope |
|---|---|---|
| Prototype | Dec 2026 – 24 Jan 2027 | 1 real unit, signed HTTP telemetry, passport, control loop, maturity v0, marketplace v0, compliance PDF, 4 roles; fleet of simulated units |
| Pilot | Q1–Q2 2027 | 3 societies in S/N wards (BMC's first wards), real batches, germination + lab tests, calibration per feedstock |
| Scale | H2 2027 | MQTT + secure element + OTA, WhatsApp operator flow, CompostIQ-inside bridge for OWC vendors |
| City | 2028 | Ward dashboards for local bodies, survival model trained on hundreds of batches, carbon-credit-grade MRV (methodology review) |

---

## 20. Risks
| Risk | Impact | Mitigation |
|---|---|---|
| Small unit never reaches thermophilic temperatures | Weak pathogen story, slow maturity | Insulation; model handles mesophilic batches; vision unit adds interlocked heater for a pasteurisation step |
| Capacitive moisture readings drift or depend on feedstock | Wrong water advice | Calibration per feedstock against oven-dry tests; recommendations capped; re-measure step; operator confirms |
| Sensor placed in water, not compost (gaming) | False records | Physical consistency checks (weight, ΔT behaviour), photos, inspections, anomaly model |
| Overwatering / odour complaints | Society stops using it | Spray caps in firmware, too-wet path recommends browns, odour sensor (vision) |
| Contamination (plastic) | Bad compost, can't sell | Two-bin segregation, photo check, inspection before harvest, grade C for internal use only |
| Format of SWM portal returns unknown | Pack needs rework | Keep data model generic; map to portal fields when confirmed (Q-05) |
| FCO amendment details unclear | Wrong quality claim | Store both versions, flag unverified; never claim "FCO compliant" without a lab report |
| Hardware failure during the demo | Demo breaks | Spare sensors, recorded real data as a fallback replay mode clearly labelled "replay" |

---

## 21. The depth check
Applied from the Ambition guide (Felix Rieseberg's four-part depth prompt, as packaged in `~/.claude/skills/deeper`).

1. **What a top professional would do that the PS doesn't ask for.** A compost engineer would calibrate the moisture sensor against oven-dry tests, measure core *and* ambient temperature (ΔT is the real heat signal), insulate a small vessel, and refuse to call compost mature on one number. A compliance lead would treat the operator log as legal evidence: append-only, signed, independently timestamped. A food-traceability person would model each batch as EPCIS-style events.
2. **The rawest material.** Raw ADC counts and load-cell counts (not "moisture %"), stored forever with calibration as separate versioned data. The SWM Rules 2026 gazette text, not news summaries. FCO Schedule IV text. Our own batch running from December.
3. **Methods and tools.** Two-point temperature calibration; oven-dry moisture calibration; Haug first-order kinetics with temperature correction; survival analysis for time-to-ready; split-conformal intervals; robust statistics (median/MAD) for anomalies; Merkle trees + hash chains + OpenTimestamps; ESP-IDF safety task with a hardware e-stop.
4. **Outside checks.** Germination index test; known calibration weights; oven-dry moisture; FCO lab report; a public verifier anyone can run; the operator's verdict on every alarm.

**Range (borrowed from other fields):** pharma batch records (every step signed, deviations recorded, not erased); aviation checklists (inspection before release); carbon-credit MRV (measurement, reporting, verification); food traceability (EPCIS events, QR on the pack).

---

## 22. Glossary
**SWM Rules 2026** Solid Waste Management Rules, 2026 · **BWG** bulk waste generator · **EBWR/EBWGR** Extended Bulk Waste Generator Responsibility (certificate) · **CPCB** Central Pollution Control Board · **SPCB/MPCB** State / Maharashtra Pollution Control Board · **BMC** Brihanmumbai Municipal Corporation · **FCO** Fertiliser (Control) Order 1985 · **OWC** organic waste converter · **ΔT** core minus ambient temperature · **PFRP** process to further reduce pathogens (≥ 55 °C, 3 days) · **GI** germination index · **C:N** carbon-to-nitrogen ratio · **Browns** dry, carbon-rich material (dry leaves) · **Greens** wet, nitrogen-rich waste · **MRV** measurement, reporting, verification · **EPCIS** GS1 standard for traceability events · **ULID** sortable unique ID · **RLS** row-level security · **OTA** over-the-air update · **LWT** MQTT last will and testament · **DPDP** Digital Personal Data Protection Act 2023.

## 23. Sources
_All opened 11 Dec 2026._
- PS02: `01-BUSINESS/source/PS02-VERBATIM.md` · https://quasar-vppcoe.vercel.app/tracks/t-2
- SWM Rules 2026: https://swmp.cpcb.gov.in/en · https://www.mpcb.gov.in/sites/default/files/SWM/SolidWasteManagementRule2026.pdf · https://indiacode.ecourtsindia.com/rules/solid-waste-management-rules-2026-4714d326/
- BMC notice coverage: https://www.hindustantimes.com/cities/mumbai-news/big-housing-societies-must-process-their-own-waste-or-pay-fine-says-bmc-101779392820508.html
- EBWGR explainer: https://earthreheal.com/ebwgr
- Market: https://dostbin.com/pricing/ · https://www.aakaargreen.com/organic-waste-converter.php · https://thegreenplanetsolutions.com/blog/how-much-does-an-on-site-composting-machine-cost-complete-2025-buyer-guide/ · https://yourstory.com/2025/07/newcycl-smart-home-composter-rawbin
- Science: https://archive.epa.gov/epawaste/nonhaz/municipal/web/pdf/chapter7.pdf · https://www.rdos.bc.ca/assets/PUBLICWORKS/SolidWaste/Composting/BC-Agriculture-Composting-Guide.pdf · Haug, *The Practical Handbook of Compost Engineering* (preview: https://api.pageplace.de/preview/DT0400.9781351409520_A37401019/preview-9781351409520_A37401019.pdf)
- FCO: https://upload.indiacode.nic.in/showfile?actid=AC_DL_64_811_00001_00001_1547794056378&filename=fert_order_1985_.pdf&type=order · https://www.agri.goa.gov.in/Upload/Acts%20And%20Rules/Schedule_IV.pdf · CPHEEO advisory: https://cdnbbsr.s3waas.gov.in/s38208974663db80265e9bfe7b222dcb18/uploads/2025/01/20250124333956128.pdf · GeM 2026 spec (link in §2.3)
- Carbon methods: https://verra.org/methodologies/avoidance-of-methane-emissions-through-composting/ · https://cdm.unfccc.int/Panels/ssc_wg/meetings/029/ssc_029_an06.pdf · https://globalgoals.goldstandard.org/standards/441_V1.0_WMH_Reduction-in-methane-emissions-from-landfills-through-decentralised-organic-waste-processing.pdf
- Neon TimescaleDB: https://neon.com/docs/extensions/timescaledb
- Parts: https://robu.in/product/capacitive-soil-moisture-sensor-v2-0/ · https://robu.in/product/7semi-ds18b20-waterproof-temperature-sensor-probe-1m-cable-2-inch-55degc-to-125degc/ · https://iotcart.in/product/50kg-load-cell-with-hx711-weight-sensor
