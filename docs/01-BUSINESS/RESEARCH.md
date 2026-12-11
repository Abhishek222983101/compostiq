---
doc: research (fact sheet)
status: filled
last_updated: 2026-12-11
---

# CompostIQ fact sheet: every number, its source, and how sure we are
Use only rows marked ✅ on slides as plain facts. ⚠️ rows go on slides only with "approx." or "assumed". ❓ rows don't go on slides.

| # | Fact | Value | Source | Status |
|---|---|---|---|---|
| F-01 | SWM Rules 2026 in force | 1 Apr 2026 (notified 27 Jan 2026) | CPCB portal swmp.cpcb.gov.in; Gazette (MPCB copy) | ✅ |
| F-02 | Bulk waste generator thresholds | ≥ 20,000 m² floor area OR ≥ 40,000 L/day water OR ≥ 100 kg/day waste; residential societies included | SWM Rules 2026 Rule 3; CPCB portal | ✅ |
| F-03 | BWG duties | Register on portal; process wet waste on site (new BWGs must; existing may take exemption + buy EBWR certificates); annual returns by 30 June | Rule 6 (India Code text) | ✅ |
| F-04 | EBWR certificate price | Set by each local body in bye-laws per CPCB norms; no national price | Rule 10(7), 39(38); EarthReheal explainer | ✅ |
| F-05 | Processing facility returns | Quarterly (by 15th of next quarter) + annual Form III incl. compost sale/use | Rule 7(c) | ✅ |
| F-06 | Mumbai BWG societies | ≈ 4,860 (BMC estimate) | Hindustan Times, 22 May 2026 | ✅ (as reported) |
| F-07 | BMC rollout | From 1 Jun 2026 in S-ward (Bhandup, Powai, Vikhroli) and N-ward (Ghatkopar), then phased | HT, 22 May 2026 | ✅ (as reported) |
| F-08 | BMC processing cost | ₹812 per tonne | HT, quoting BMC deputy commissioner | ✅ (as reported) |
| F-09 | Supreme Court direction | 19 Feb 2026 | HT | ✅ (as reported) |
| F-10 | Society-scale composting machine cost | ₹1.2 L – ₹6 L (25–200 kg/day) | Green Planet Solutions 2025 guide (vendor blog) | ⚠️ vendor source |
| F-11 | 250 kg/day OWC price | ₹8–12 L | Aakaar Green price table (vendor) | ⚠️ vendor source |
| F-12 | DOSTBin prices | Aerator ₹22k, Electric Twin ₹38k/bin, Telemetry IoT bin ₹18k + gateway (ex-GST) | dostbin.com/pricing | ✅ |
| F-13 | Ideal moisture | 50–60% (EPA); 40–60% wet basis (BC guide) | US EPA Ch. 7; BC On-Farm Composting guide | ✅ |
| F-14 | Ideal C:N at start | ≈ 30:1; < 25:1 risks odour; finished 15–20:1 | US EPA Ch. 7 | ✅ |
| F-15 | Pathogen kill | > 55 °C for ≥ 3 days (in-vessel); windrows 15 days + 5 turns | US EPA Ch. 7 | ✅ |
| F-16 | Phase temperatures | Thermophilic 45–70 °C; turn if < 45 or > 65 °C; curing < 40 °C | BC guide | ✅ |
| F-17 | Maturity testing | No single reliable test; use a combination | US EPA Ch. 7 | ✅ |
| F-18 | FCO city compost (1985, Sched. IV, as amended) | Moisture 15–25%, C:N < 20, pH 6.5–7.5, EC ≤ 4 dS/m, pathogens nil, heavy-metal caps | India Code FCO text; CPHEEO 2018 advisory | ✅ |
| F-19 | FCO "as amended up to Oct 2024" | pH 6.0–8.0, EC ≤ 6.0, N+P+K ≥ 1.2%, moisture max 25 | GeM 2026 product spec (secondary) | ⚠️ read the amendment (Q-06) |
| F-20 | IPCC composting CH₄ factor | 4 g CH₄/kg waste (wet basis), 10 g/kg dry basis | CDM AMS-III.F text (citing 2006 IPCC Vol. 5 Table 4.1) | ✅ |
| F-21 | Carbon methods for composting | CDM/Verra AMS-III.F; Gold Standard "Reduction in methane emissions from landfills through decentralised organic waste processing" (May 2024) | verra.org; goldstandard.org | ✅ |
| F-22 | Gold Standard method excludes legally mandated processing | "shall demonstrate that organic waste … is not under the purview of a legal mandate" | GS methodology §3.2.1(e) | ✅ (so carbon credits likely don't apply to BWG societies; we only report CO₂e as an estimate) |
| F-23 | Neon supports TimescaleDB | Apache-2 features only; no compression | neon.com/docs/extensions/timescaledb | ✅ |
| F-24 | Part prices | ESP32 ₹724; capacitive moisture v2.0 ₹39–67; DS18B20 waterproof ₹76–291; HX711 ₹100–121; 50 kg load cell + HX711 kit ₹157 | robu.in, robodium, iduino, iotcart listings, Dec 2026 | ✅ (listing prices) |
| F-25 | Compost selling price to nurseries in Mumbai | — | to collect (Q-07) | ❓ |
| F-26 | Haug temperature-correction constants (1.066, 1.21) | — | Haug, *Practical Handbook of Compost Engineering* | ⚠️ check the book before quoting |
| F-27 | PS02 sponsor "ATS" = Aniruddha Telemetry Systems | — | PS video + LinkedIn | ⚠️ assumed (Q-11) |
| F-28 | Rawbin (Newcycl) home composter | ₹9,499–11,499, IoT sensors, compost exchange | YourStory, Jul 2025 | ✅ (as reported) |

**Important nuance (F-22):** because SWM Rules 2026 *mandate* on-site processing for bulk generators, carbon-credit methods that require "no legal mandate" probably don't apply to those societies. Don't pitch carbon-credit revenue for them; pitch CO₂e only as a labelled impact estimate.

## Competitor notes
| Player | What | Gap we fill |
|---|---|---|
| OWC machine makers (Aakaar Green, Ecopollutech, Reva, etc.) | PLC machines with sensors, 25–2,000 kg/day | Data stays on the panel; no batch identity, passport, buyer link |
| DOSTBin | Manual/electric bins, app (reminders, sell compost to farmers), IoT Telemetry bin | No signed records, no explainable maturity, no compliance pack |
| Newcycl Rawbin | Home IoT composter, compost exchange | Household scale, not society compliance |
| Daily Dump-style manual systems | Low-cost composters | No data at all |
| ThingsBoard/Blynk-style IoT dashboards | Generic charts | No composting logic, lifecycle, market or compliance |
