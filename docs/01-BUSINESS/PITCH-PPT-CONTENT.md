---
doc: pitch-ppt-content
status: filled
last_updated: 2026-12-11
---

# CompostIQ: PPT content and design brief (QUASAR 5.0, PS02)
**For the deck team.** Each slide has: what the template asks, the **RIGHT side** (words on the slide), the **LEFT side** (the visual + a ready image prompt), speaker notes, and footer sources.

**Template:** `source/quasar-5-0-idea-submission-template.pptx` (also the Google Slides link on Unstop for PS 01–04). **Slide 0 (team info) + exactly 5 slides. Do not add slides.** The pitch video link goes on **Slide 5**.

> ⚠️ **Read before building**
> 1. The template says *"AI-generated or automatically generated PPT content is strictly prohibited"* and *"Ensure all information and research findings are genuine. Provide references wherever applicable."* Treat this doc as **notes**. Rewrite every line in your own words, keep the facts and links, and make the visuals yourselves (image prompts are only a starting point; draw the architecture diagram by hand).
> 2. File name: `teamname_problemstatementnumber_projectname` → e.g. `TeamName_PS02_CompostIQ.pptx`.
> 3. Keep the template's layout (team-name strip, VPPCOE footer bar). Our left/right split sits inside the content area.
> 4. Submit by **18 Dec** (hard deadline 25 Dec 11:59 pm IST). Online pitches start 20 Dec, 5 minutes per team.

---

## 0. Slide design system (use on every slide)
Matches the app (Bunker-style shell, `03-SYSTEM/PROTOTYPE-UI-MAP.md §2`) so screenshots sit naturally. Corner-bracket frames around visuals echo the app.
| Token | Value | Use |
|---|---|---|
| Background panel | Off-white `#FAFAFA` (same as the app) | Content area |
| Ink | `#09090B` | Headlines, body, measured data |
| Accent | Ember `#C2410C` | ONE highlight per slide (the key number or the core-temperature line) |
| Estimate | Slate `#3F5A86` | Anything estimated: dashed lines, "Estimate" tags |
| Good / Risk | `#2F6B3E` / `#B42318` | Pass / fault only |
| Headline font | Instrument Serif (free, Google Fonts), like the app | 32–40 pt |
| Body font | Inter Tight or Source Sans (Allo if installed) | 14–16 pt, ≤ 6 bullets, ≤ 12 words each |
| Numbers, codes | IBM Plex Mono | e.g. `CIQ-PWI-A-0042`, `55 °C` |
| Grid | 16:9; **left 55% visual, right 45% text**; 0.5" margins | All slides |

**Every content slide:**
```
┌──────────────────────────────────────────────────────────────┐
│ [Team name strip]                     SLIDE TITLE (template)  │
├───────────────────────────────┬──────────────────────────────┤
│                               │  Headline (one sentence)      │
│     LEFT: VISUAL              │  • bullet                     │
│     (screenshot, photo of     │  • bullet                     │
│      our unit, or diagram)    │  • bullet                     │
│                               │  ★ Key number in ember        │
├───────────────────────────────┴──────────────────────────────┤
│ Sources: short refs                              [footer bar] │
└──────────────────────────────────────────────────────────────┘
```
**Image prompting rules:** image models garble text. Ask for shapes, icons, arrows and empty label boxes, then type labels yourselves. Paste this **style prefix** before every prompt:
> **STYLE PREFIX:** *"Flat editorial illustration, clean off-white background (#FAFAFA), near-black ink lines (#09090B), one ember-orange accent (#C2410C), muted slate-blue (#3F5A86) for secondary elements, hand-drawn notebook feel, generous whitespace, no gradients, no glow, no purple, no photorealism, no text, leave blank rounded label boxes where text will go, 4:3 panel, high resolution."*

**Prefer real over generated:** a photo of our unit (even half-built), real app screenshots (`docs/screens/deck/`), a real temperature curve from our batch. Judges trust real things.

---

## SLIDE 0: Team information (template page)
| Field | Fill with |
|---|---|
| Team Name | _<team name>_ |
| PS ID | **PS02** |
| PS Domain | **Waste Management** |
| Country Name | India |
| Project Title | **CompostIQ: every kilo, proven** (or the team's final name, D-01) |
| Team Members | Leader + up to 3 members (names as on college IDs) |

---

## SLIDE 1: Proposed Solution
_Template asks: analysis and understanding of the PS · how the idea works · key features and unique aspects._

### RIGHT side (slide text)
**Headline:** Mumbai's big housing societies now have to compost their own wet waste, and prove it. Today nobody can.

**The problem (3 bullets)**
- **SWM Rules 2026** (in force 1 Apr 2026): societies with ≥ 20,000 m², ≥ 40,000 L/day water or ≥ 100 kg/day waste must process wet waste on site and file annual returns.
- **BMC** counts about **4,860** such societies in Mumbai; enforcement began 1 Jun 2026 in S and N wards.
- Composting fails quietly: too wet → smell, too dry → stalls, no record of what happened, no way to show buyers it's finished.

**Our solution: CompostIQ**
A smart compost unit + platform that turns every batch into a **Batch Passport**:
- **Weighs and watches**: real temperature (core + ambient), moisture and weight, sent every minute
- **Fixes itself safely**: stirs on schedule; works out exactly how much water or dry leaves to add, then re-checks
- **Honest AI**: maturity shown as a range with reasons ("ready in 9–14 days"), never a fake "81%"
- **Proof anyone can check**: every reading signed by the unit; QR on the bag opens the batch's full history

**What makes it different:** *Measure, don't claim.* The bin is the cheap part; we sell the proof.

### LEFT side (visual)
**Concept:** "Before vs after". Left: a society compost pit with question marks (smell? ready? how much?). Right: our unit with a phone showing the passport and a QR tag on a compost bag.
**Best version:** a real photo of our unit on the right half.
**Image prompt:**
> STYLE PREFIX + *"Split illustration. Left half: an open compost pit behind apartment buildings with flies, a wrinkled-nose face icon, a calendar with a question mark and a weighing scale with a question mark. Right half: a neat green cabinet-style compost unit with a small display, a smartphone beside it showing a line chart, and a kraft-paper compost bag with a square QR tag. A bold arrow from left to right. Leave three blank label boxes under the right side."*
Labels to type: "Today: no data, no proof" · "CompostIQ" · "Weighed · Monitored · Proven".

### Speaker notes (≈ 45 s)
"Since April, big housing societies have to compost their own wet waste and file returns. BMC says about 4,800 Mumbai societies are covered. The machines exist. What doesn't exist is proof: how much went in, did it actually compost, is it ready, can a buyer trust it. CompostIQ does the composting and keeps the proof. Every reading is signed by the unit, every action is logged, and a QR on the bag opens the whole history."

### Footer sources
MoEFCC SWM Rules 2026 (Gazette, 27 Jan 2026) · CPCB SWM portal · Hindustan Times, 22 May 2026 (BMC notice)

---

## SLIDE 2: Technical Approach
_Template asks: technologies, tools, frameworks and hardware · system architecture and methodology · flowcharts/diagrams._

### RIGHT side (slide text)
**Headline:** Safe hardware at the edge, signed data in the middle, honest AI on top.

**How it works**
1. **Sense**: ESP32 reads 2 × DS18B20 (core + ambient), capacitive moisture, load cell + HX711, motor current
2. **Act safely**: stirrer and spray run only if the lid is shut, the tank has water and caps aren't exceeded; firmware can refuse the server
3. **Sign**: every reading is signed by the unit and numbered; tampered or replayed data is quarantined
4. **Think**: phase detection + a compost-kinetics model give maturity as a range with reasons; anomaly rules catch faults
5. **Prove**: each batch is a hash-chained history; anyone can verify it from the QR

**Tech stack**
- **Hardware:** ESP32, DS18B20, capacitive moisture v2.0, 4 × 50 kg load cells + HX711, INA219, 12 V worm-gear motor, diaphragm pump, lid switch, float switch, e-stop
- **Firmware:** C++ (PlatformIO), safety state machine with unit tests
- **Cloud:** Next.js + TypeScript on Vercel, Neon Postgres (+ TimescaleDB), signed HTTPS ingest (MQTT in production)
- **ML:** Python for model fitting + prediction intervals; TypeScript engine in the app

### LEFT side (visual): the architecture diagram
**Draw this one yourselves** (draw.io / Excalidraw / PowerPoint shapes). Judges zoom in on diagrams; generated text looks fake.
```
 [ Compost unit: sensors · stirrer · spray · interlocks ]   ← Edge (C++ on ESP32)
               │ signed readings (HMAC / ECDSA)
 [ Ingest: verify signature · sequence · quarantine ]      ← Trust
               │
 [ Engine: phase · maturity range · anomalies · moisture formula ]  ← Intelligence
               │
 [ Postgres: batches · readings · append-only passport ]   ← Data
               │
 [ Operator app · Society dashboard · Marketplace · Public passport (QR) ]  ← Experience
```
Colours: edge in ink, trust layer in ember, estimates in slate. Add a small inset: the moisture formula `W = M·(t − m)/(1 − t)` (judges like a real equation).

### Speaker notes (≈ 45 s)
"The unit is the safety boss: the server can ask for a stir or a spray, but the firmware checks the lid, the tank and its caps first, and can say no. Every reading is signed by the unit, so the data can't be quietly edited later. On top, our engine detects the composting phase from the temperature curve, and gives maturity as a range with reasons, because there's no single reliable maturity test. A person still approves the harvest."

### Footer sources
US EPA Decision-Maker's Guide to SWM, Ch. 7 (composting parameters) · Haug, *Practical Handbook of Compost Engineering* (kinetics) · Neon docs (TimescaleDB)

---

## SLIDE 3: Feasibility & Viability
_Template asks: technical, economic and operational feasibility · challenges, risks, limitations · resources and strategies._

### RIGHT side (slide text)
**Headline:** Built from ₹6–8k of parts, running on free cloud tiers, already producing real data.

**Technical:** every part is off the shelf in India; firmware and app run today; safety interlocks tested on camera.
**Economic:** prototype bill of materials ≈ **₹6,000–8,500** vs ₹1.2–6 lakh for society-scale composting machines; cloud cost near zero at pilot scale.
**Operational:** one operator, 5 minutes a day: the app says what to do and how much; works in English, Hindi and Marathi.

**Risks → what we do**
| Risk | Our fix |
|---|---|
| Small bins don't get hot enough | Insulation; model handles cooler batches honestly; heater step in v2 |
| Moisture sensor drift | Calibrated against oven-dry samples; re-check after every correction |
| Overwatering / smell | Firmware caps per spray and per day; "too wet" adds dry leaves instead |
| Fake data | Signed readings, weight/temperature cross-checks, inspections |
| Contamination | Separate wet/dry bins, photo check, inspection before harvest |

**Honest limit:** we don't certify compost; lab reports are attached when a batch is sold for agriculture (FCO).

### LEFT side (visual)
**Best version:** photo of our wired unit with callouts for each sensor + a small BOM table (top 6 parts with ₹).
**Image prompt (if no photo yet):**
> STYLE PREFIX + *"Exploded-view line illustration of a small compost bin: a bucket with a motor on top driving a paddle, a probe going into the compost, a flat moisture sensor, four small load cells under a platform, a little water pump with a tank, and a small electronics box. Thin leader lines from each part to empty label boxes on the side."*

### Speaker notes (≈ 40 s)
"Everything here is buyable in Mumbai for under ₹8,500. The hard parts aren't the parts, they're the failure modes: small bins that don't heat up, sensors that drift, overwatering. We designed for each one: insulation, calibration against oven-dry samples, and hard caps in firmware. And we're honest that we don't certify compost; when a batch is sold for farming, a lab report gets attached."

### Footer sources
robu.in / iotcart.in listings (Dec 2026) · Green Planet Solutions 2025 composting machine cost guide · FCO 1985 Schedule IV

---

## SLIDE 4: Impact & Benefits
_Template asks: impact on the target audience · social, economic, environmental benefits · scalability and outcomes._

### RIGHT side (slide text)
**Headline:** From "we compost, trust us" to weighed, dated proof, for thousands of Mumbai societies.

**For societies (economic)**
- Compliance records produced automatically, ready for the annual return due **30 June**
- Compost becomes income or free garden soil instead of a cost
- Fewer failed batches: the app catches stalls, smell and drying early

**Social**
- Operators get clear daily tasks in their language; their work is recorded and credited
- Residents get a monthly "your wing composted X kg" update

**Environmental**
- Wet waste stays out of landfill, measured to the gram
- Methane avoided reported as a clearly labelled **estimate** using published carbon methods (CDM AMS-III.F, Gold Standard decentralised processing)

**Scale:** one unit → many units → many societies on one platform. Other vendors' machines can feed the same passport.

### LEFT side (visual)
**Concept:** Mumbai ward map with dots for societies, lines from societies to nurseries/farms (compost flow), and three badges: ₹, people, leaf.
**Image prompt:**
> STYLE PREFIX + *"Minimal outline map of Mumbai's coastline with a few clusters of small apartment-building icons, thin ember-orange curved lines flowing from the buildings to small plant-nursery and farm icons at the edges. Three circular badges at the bottom with icons: a rupee coin, a group of people, a leaf. No text, blank label boxes beside each badge."*

### Speaker notes (≈ 40 s)
"For a society, the win is simple: the proof the law asks for, produced automatically, plus compost they can use or sell. For operators, clear tasks in Marathi or Hindi. For the city, waste that stays out of landfill, measured, not guessed. And because the passport can take data from any machine, this scales past our own bins."

### Footer sources
SWM Rules 2026 Rule 6(h) (annual returns by 30 June) · BMC notice (HT, May 2026) · Verra AMS-III.F · Gold Standard methodology for decentralised organic waste processing (May 2024)

---

## SLIDE 5: Business Model & Market Analysis (+ pitch video link)
_Template asks: value proposition, target customers, revenue streams, cost structure · competitors · USPs · 1–2 min video link on THIS slide._

### RIGHT side (slide text)
**Value proposition:** "Compost your waste. Prove it. Sell what you make."

**Customers:** bulk-generator housing societies · facility-management companies running society operations · compost-machine vendors · buyers (nurseries, urban farms, landscapers) · later, municipal wards

**Revenue `[our assumptions, to validate]`**
- Unit + install (one-time)
- Subscription for the passport, compliance pack and alerts
- "CompostIQ inside" licence for other vendors' machines
- Small marketplace fee per order

**Costs:** hardware, installation and service, cloud, sales through facility-management firms

**Competition**
| | Composting machines (OWC) | DOSTBin app + IoT bin | BMC user-fee route | **CompostIQ** |
|---|---|---|---|---|
| Real sensor data | ✓ (on the panel) | ~ | ✗ | **✓** |
| Signed, tamper-evident record | ✗ | ✗ | ✗ | **✓** |
| Safe automatic correction with re-check | ~ | ~ | ✗ | **✓** |
| Maturity as an honest range | ✗ | ✗ | ✗ | **✓** |
| Buyer-facing passport + marketplace | ✗ | ~ (sell to farmers) | ✗ | **✓** |
| Compliance pack for SWM 2026 | ✗ | ✗ | n/a | **✓** |
| Cost | ₹1.2–12 L | ₹18–38k per bin | recurring fee | **low hardware cost + subscription** |

**USPs:** signed Batch Passport · closed-loop moisture with re-check · honest maturity ranges · works with other vendors' machines

**🎥 Pitch video:** _<paste link, set to "Anyone with the link can view">_ + QR

### LEFT side (visual)
**Concept:** business-model canvas-lite: centre circle "CompostIQ", four customer circles around it, ember arrows in (₹), ink arrows out (value), QR for the video in the corner.
**Image prompt:**
> STYLE PREFIX + *"A central circle with a small compost-bin icon, surrounded by four smaller circles each with an icon: an apartment building, a toolbox (facility manager), a factory (machine vendor), a potted plant (nursery). Ember-orange arrows point inward with small rupee symbols, ink arrows point outward with check marks. Bottom-right corner: an empty square frame for a QR code. No text, blank label boxes under each circle."*

### Speaker notes (≈ 35 s)
"Societies pay for the unit and a small subscription for the proof. Facility-management companies are our channel. They already run society operations. Compost-machine vendors can plug into the passport too. Against machines, apps and the BMC fee, we're the only one that gives a signed record, safe self-correction, honest maturity and a buyer-ready passport in one."

### Footer sources
DOSTBin pricing page · Aakaar Green OWC price list · Green Planet Solutions guide

---

## Online round (5 minutes): how to use these slides
- 0:00–0:40 Slide 1 problem (lead with the law + the 4,860 number)
- 0:40–1:40 Slide 2 how it works (point at the diagram; say the formula out loud)
- 1:40–2:30 **Show the app or a 20-s screen recording**: live chart → recommendation → re-check → passport Verify
- 2:30–3:20 Slide 3 feasibility + risks
- 3:20–4:10 Slide 4 impact
- 4:10–4:50 Slide 5 business + competition
- 4:50–5:00 Close: "Every kilo, proven."
Judge Q&A prep: `HACKATHON-PLAN.md §7`.

## Final checklist before submitting
- [ ] Every line rewritten in our own words; no pasted AI text
- [ ] Every number has a source in the footer
- [ ] Architecture diagram drawn by us
- [ ] Real photo of the unit (even half-built) and real app screenshots, where possible
- [ ] Video 1–2 min, public link + QR on Slide 5
- [ ] File named `TeamName_PS02_CompostIQ`
- [ ] Exactly Slide 0 + 5 slides
- [ ] Fonts ≥ 14 pt; no paragraph longer than 2 lines
