---
doc: project-overview
status: filled
last_updated: 2026-12-11
---

# CompostIQ in plain words (read this first if you're new to the team)
Ten minutes to understand what we're building, why, and which parts matter most. For detail, follow the links.

## The idea in one paragraph
Big housing societies in Mumbai now have to compost their own kitchen waste, by law, and report it. Composting is easy to get wrong (too wet, too dry, never gets hot) and nobody keeps proper records. We build a small smart compost unit that weighs what goes in, watches temperature and moisture, stirs and waters itself safely, and tells the operator exactly what to do. Every reading is signed by the unit and every action goes into a history that can't be quietly edited, the **Batch Passport**. When the compost is ready and a person has checked it, the passport goes on the bag as a QR code. Buyers scan it; the society uses the same records for its legal returns.

## Why we picked this problem
Fintech and EdTech were full. Of the three PS left, this one plays to software and data, has a real law behind it (SWM Rules 2026, BMC enforcement since June 2026), and the hardware is cheap. Full ranking: owner's chat, 11 Dec.

## The five things that make us different
1. **Signed data.** Each reading carries a signature from the unit and a sequence number. Change one byte and the server rejects it.
2. **The Batch Passport.** Every event is chained to the one before it by a hash. Edit anything, and the chain breaks at that point. Anyone can check it in their browser.
3. **A real control loop.** For moisture, we calculate how much water (or dry leaves) is needed with a formula, apply it safely, wait, and measure again. The before/after is saved as evidence.
4. **Honest AI.** Maturity is shown as a range with reasons, never a single fake percentage. Predictions and measurements look different on screen (dashed vs solid).
5. **Safety in the device.** The server can only ask. The firmware checks the lid, the water tank and its limits, and can refuse. Opening the lid stops the motor.

## How the pieces fit
```mermaid
flowchart LR
    A["Unit<br/>(ESP32 + sensors + motor + pump)"] -- "signed readings every 60 s" --> B["Ingest<br/>(checks signature + order)"]
    B --> C["Engine<br/>(phase · maturity · anomalies · moisture formula)"]
    C --> D["Database<br/>(readings · batches · passport chain)"]
    D --> E["Apps<br/>operator · society · buyer · public passport · fleet"]
    E -- "approve spray / stir" --> B
    B -- "commands (device may refuse)" --> A
```

## Which code matters most (when you read the repo later)
| File / folder | Why it matters |
|---|---|
| `apps/web/src/lib/engine/chain.ts` | The passport's integrity. If this is wrong, the whole trust story is wrong |
| `apps/web/src/app/api/device/ingest/route.ts` | Where signed data enters; rejects anything fishy |
| `apps/web/src/lib/engine/maturity.ts`, `phase.ts` | The "AI" the judges will ask about |
| `apps/web/src/lib/engine/moisture.ts` | The formulas; simple, but must be right |
| `firmware/src/safety.cpp` | The interlocks; this is what keeps hands and the bin safe |
| `sim/` | Simulated units for the fleet story, always labelled |

## The AI and ML, honestly
- **Phase detection:** rules on the smoothed temperature curve (core minus ambient).
- **Maturity:** a compost-engineering model (decay speeds up with temperature) gives progress; each batch tunes it with its own weight loss; we turn it into a range. Later, with many real batches, a survival model ("time until ready") and calibrated intervals.
- **Anomalies:** known sensor fault values, stale data, impossible weight jumps, unusual temperature compared with the batch's own recent pattern.
- **Optional:** a photo check for plastic at intake, and a chat helper that only answers from the batch's data.
- **Checks from outside:** oven-dry moisture tests, known weights, a seed germination test, and (for sale) a lab report.

## What we're honest about
Small bins may not get hot enough to kill pathogens; we don't claim they do. We don't certify compost. Simulated and replayed data are always labelled. The market prices are placeholders until we ask real nurseries.

## Where to go next
- Building the deck → `01-BUSINESS/PITCH-PPT-CONTENT.md`
- Building the unit → `03-SYSTEM/HARDWARE.md`
- Building the app → `04-DELIVERY/BUILD-PLAN.md` + `03-SYSTEM/SYSTEM-ARCHITECTURE.md`
- The big picture for judges → `03-SYSTEM/VISION-ARCHITECTURE.md`
