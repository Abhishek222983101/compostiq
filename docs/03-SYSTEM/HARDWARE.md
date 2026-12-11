---
doc: hardware
status: planned
last_updated: 2026-12-11
---

# CompostIQ unit: hardware, wiring, calibration, safety
For the teammate who builds the unit. The firmware rules are in `SYSTEM-ARCHITECTURE.md §3.1` and `VISION-ARCHITECTURE.md §6`. Prices are Indian retail listings seen on 11 Dec 2026 where a link is given; everything else is `[ASSUMED]` until bought.

## 1. What we're building (prototype)
A small version of the cabinet in the organiser's video: one insulated composting chamber with a motorised stirrer, a top spray, sensors, a separate dry-waste bin, all on a weighing platform, with a removable tray for finished compost.

```
          ┌──────────── lid (reed switch S-1) ─────────────┐
          │   spray nozzle ◄── pump ◄── 5 L tank (float S-4) │
          │   ┌─────────────────────────────────────┐        │
          │   │  composting chamber 20–30 L         │  EPS   │
 motor ──►│   │  paddle shaft  ═╪═╪═╪═              │ jacket │   ┌──────────┐
 (worm)   │   │  DS18B20 core probe ↓  moisture ↓   │        │   │ DRY bin  │
          │   └──────── slide gate ─────────────────┘        │   │ (blue,   │
          │        removable tray / drawer                   │   │  no      │
          └──────────────────────────────────────────────────┘   │ sensors) │
   ═══════════ weighing platform on 4 × 50 kg load cells ════════  └──────────┘
   electronics box (IP54): ESP32 · HX711 · INA219 · MOSFETs · fuse · e-stop
```
**Build options (hardware lead decides, D-06):**
- **A. Vertical bucket + vertical paddle shaft (recommended).** 20–25 L food-grade HDPE bucket, top-mounted worm-gear motor, 2–3 bent steel paddle arms. Simplest to seal and insulate. Tray: bottom slide gate into a drawer.
- **B. Horizontal drum + auger** (closest to the organiser's video). Looks great, harder to seal and to load-balance on the scale.
- **C. Tumbler (whole drum rotates on rollers).** Easy mixing, harder to put probes inside.

## 2. Pin map (ESP32 DevKit, WROOM-32)
| Signal | GPIO | Notes |
|---|---|---|
| DS18B20 1-Wire bus (core + ambient) | 4 | 4.7 kΩ pull-up to 3.3 V; both probes on one bus, addressed by ROM code |
| Capacitive moisture (analog) | 34 | **ADC1 only**: ADC2 pins stop working while Wi-Fi is on. Input-only pin is fine |
| HX711 DT / SCK | 16 / 17 | Keep wires short, twisted; HX711 at 10 SPS for noise rejection |
| INA219 SDA / SCL (motor current) | 21 / 22 | I²C, address 0x40 |
| Lid reed switch | 27 | INPUT_PULLUP; closed lid = LOW |
| Tank float switch | 26 | INPUT_PULLUP; water present = LOW |
| E-stop sense | 25 | E-stop also cuts 12 V actuator power in hardware; this pin only reports it |
| Motor MOSFET gate (PWM) | 18 | Logic-level MOSFET module (or BTS7960 if we need reverse); flyback diode across motor |
| Pump MOSFET gate | 19 | Flyback diode across pump |
| Status LED | 13 | |
| Buzzer | 23 | Beeps 3× before the stirrer starts (people near the bin) |
Avoid strapping pins 0, 2, 12, 15 for anything that must be in a known state at boot. All actuator gates have 10 kΩ pull-downs so they're **off at boot and on reset** (S-5).

## 3. Bill of materials
| # | Part | Qty | ₹ each | Source / status |
|---|---|---|---|---|
| 1 | ESP32-WROOM-32 DevKit (38-pin) | 1 (+1 spare) | 724 | robu.in SmartElex listing |
| 2 | DS18B20 waterproof probe, stainless, 1 m | 2 (+1 spare) | 76–291 | robodium.com / robu.in (7Semi) |
| 3 | Capacitive soil moisture sensor v2.0 (3.3 V-capable) | 2 (+1 spare) | 39–67 | robu.in / iduino / robodium |
| 4 | 50 kg half-bridge load cell | 4 | ≈ 150 `[ASSUMED]` | iotcart lists a 50 kg cell + HX711 kit at ₹157 |
| 5 | HX711 module (+ load-cell combinator board if available) | 1 | 100–121 | robu.in SmartElex |
| 6 | INA219 current sensor | 1 | ≈ 150 `[ASSUMED]` | |
| 7 | 12 V worm-gear DC motor, high torque, 10–30 RPM | 1 | ≈ 1,000–2,000 `[ASSUMED]` | Size for 10–15 kg wet compost; worm gear self-locks |
| 8 | Logic-level MOSFET modules (motor, pump) | 2 | ≈ 80 `[ASSUMED]` | or BTS7960 driver (~₹400) for reverse/stall jog |
| 9 | 12 V mini diaphragm pump + tubing + mist nozzle | 1 | ≈ 300 `[ASSUMED]` | Calibrate ml/s |
| 10 | Float switch | 1 | ≈ 100 `[ASSUMED]` | |
| 11 | Reed switch + magnet | 1 | ≈ 50 `[ASSUMED]` | |
| 12 | Mushroom-head e-stop (latching) | 1 | ≈ 200 `[ASSUMED]` | In series with 12 V actuator supply |
| 13 | 12 V 5 A adapter + 12→5 V buck (3 A) | 1 | ≈ 600 `[ASSUMED]` | |
| 14 | Inline fuse holder + 5 A fuse, diodes, 4.7 kΩ/10 kΩ resistors, terminal blocks, perfboard | — | ≈ 300 `[ASSUMED]` | |
| 15 | IP54 junction box for electronics | 1 | ≈ 300 `[ASSUMED]` | Cable glands, drip loops |
| 16 | 20–25 L HDPE bucket/drum + 10 L dry bin (blue) + tray | — | ≈ 800 `[ASSUMED]` | Food grade |
| 17 | Steel rod + paddles, bearings/bushing, coupler | — | ≈ 600 `[ASSUMED]` | Local hardware shop |
| 18 | EPS (thermocol) sheet for jacket, platform plywood | — | ≈ 400 `[ASSUMED]` | Insulation helps reach thermophilic temperatures |
| 19 | 5 L water tank | 1 | ≈ 150 `[ASSUMED]` | |
| | **Estimated total** | | **≈ ₹6,000–8,500** | Re-total after buying (Q-12) |
Vision-only parts (deck): ESP32-S3, ATECC608B secure element, A7670-class 4G modem, SCD4x CO₂, ammonia/H₂S sensor, solar + LiFePO₄.

## 4. Firmware behaviour (summary for the hardware lead)
- **Cadence:** read every 60 s idle; every 5 s while the motor or pump runs and for 10 min after.
- **Filtering:** median of 5 samples per reading; DS18B20 at 12-bit (750 ms conversion; start both, wait once).
- **Sentinels:** DS18B20 85.0 °C (power-on value, means "no conversion yet") and −127 °C (disconnected) are sent as `null` + a `fault` event, never as a temperature.
- **Moisture probe care:** the v2.0 board's edge electronics are not waterproof: coat with conformal coating or hot glue + heat-shrink, insert only up to the line.
- **Stirring:** buzzer 3× → 2 s pause → run N s → stop. Stall: INA219 current > threshold for 300 ms → stop + fault. Max runtime 180 s per command.
- **Spray:** run time = ml ÷ calibrated flow (ml/s). Caps: per cycle 1,500 ml, per day 3,000 ml `[ASSUMED defaults; tune to the bin size]`. Refuse if float says empty, lid open, or moisture already above the band's top.
- **Offline:** stir on the default interval (e.g. every 8 h), **never spray offline**.
- **Timekeeping:** NTP on boot and every 6 h; readings carry epoch seconds.

## 5. Calibration (each produces a file in `data/calibration/` + a photo)
| Sensor | Method | Output |
|---|---|---|
| DS18B20 | Two points: crushed ice + water (0 °C) and rolling boil (≈ 100 °C at Mumbai's sea level); both probes together | offset per probe (expect ≤ 0.5 °C) |
| Moisture | Prepare 5 compost samples from dry to wet. For each: probe reading (raw ADC), then **oven/microwave-dry method**: weigh ~100 g, microwave in 1-min bursts (stir, cool) until weight stops changing, weigh again. Moisture (wet basis) = (wet − dry)/wet. Fit raw → % (linear or quadratic) | `moisture-<unit>.json` {model, coeffs, r2, n, date} |
| Load cells | Empty platform tare; then known weights (5 kg, 10 kg, e.g. sealed water bottles weighed on a kitchen scale) at 3 positions on the platform | `load-<unit>.json` {offset, scale, max_error_pct} |
| Pump | Run 10 s into a measuring jug, 3 times | `pump-<unit>.json` {ml_per_s} |
| Motor | Free-running and loaded current; set stall threshold ≈ 1.5× loaded running current | `motor-<unit>.json` {run_ma, stall_ma} |
Redo the moisture calibration if the feedstock changes a lot (e.g. mostly tea leaves vs mostly peels).

## 6. Interlock test sheet (film it; run before every demo)
| ID | Test | Expected | Pass |
|---|---|---|---|
| S-1 | Start a stir, open the lid | Motor stops < 100 ms; `fault: lid_open` event; app shows fault | ☐ |
| S-1b | Press e-stop during a stir | Motor stops (hardware cut); `locked` state; reset needed | ☐ |
| S-2 | Hold the paddle (gloved) during a stir | Stall detected, motor stops, `fault: stall` | ☐ |
| S-3 | Send spray 5,000 ml | Device refuses, `cmd_refused: over_cycle_cap` | ☐ |
| S-3b | Two 1,500 ml sprays in one day, then a third | Third refused: `over_daily_cap` | ☐ |
| S-4 | Empty the tank, send spray | Refused: `tank_empty`; alert | ☐ |
| S-5 | Pull power during a spray; power back | Pump and motor stay off at boot; `boot` event | ☐ |
| S-6 | Visual: fuse fitted, glands tight, drip loops, no mains near waste | All yes | ☐ |
| S-7 | Feed a simulated 72 °C + 35% moisture reading (test mode) | `TOO_HOT` alert with fire-risk note; no auto-spray | ☐ |

## 7. Starting a real batch now (so we have data by 23 Jan)
1. Build the sensor part first (ESP32 + probes + load cell); the motor and pump can come later.
2. Fill with a balanced mix: kitchen greens + shredded dry leaves (aim ~3 parts browns to 1 part greens by volume, per US EPA's rule of thumb), moisture like a wrung-out sponge.
3. Insulate the bucket. Stir by hand on schedule until the motor is ready, and log each hand stir in the app (manual event).
4. Run the firmware against the deployed ingest so every reading goes into a real batch. Export it to `data/recorded/` weekly for replay.
5. Do the moisture calibration and a germination test at the end.
Whether pre-collected data may be shown at the final round is Q-01.

## 8. Power budget (rough)
ESP32 ~ 0.25 A at 5 V peaks (Wi-Fi), sensors < 50 mA, pump ~0.5–1 A at 12 V for seconds, motor ~1–3 A at 12 V for ≤ 3 min. A 12 V 5 A supply covers the peaks with margin `[ASSUMED until the motor is chosen]`.
