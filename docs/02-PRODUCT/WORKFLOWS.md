---
doc: workflows
status: filled
last_updated: 2026-12-11
---

# CompostIQ workflows
Two demo journeys and the daily operator loop. Personas: `VISION-ARCHITECTURE.md §3`.

## W1: one batch, peel to sold bag (the demo story)
| # | Who | Does | System does | Proof on screen |
|---|---|---|---|---|
| 1 | Resident | Drops peels and tea leaves in the green (wet) lid; packaging goes in the blue (dry) bin | Lid opens → intake weighed | `intake 3.4 kg` event |
| 2 | Raju (operator) | Snaps the intake (⭐) | Vision flags a wrapper | "Remove 1 plastic wrapper" task |
| 3 | Unit | — | Reads every 60 s, signs, sends | Live chart on `/units/PWI-A` |
| 4 | Engine | — | Moisture 38% < band 50–60% → recommends 1.1 L with the formula | Recommendation card |
| 5 | Raju | Taps "Approve" | Command queued → device checks interlocks → sprays → stirs | `spray_done 1,100 ml`, `stir_done 120 s` |
| 6 | Engine | — | Waits 10 min, re-measures | "Improved 38% → 53%" |
| 7 | Engine | — | Phase moves to thermophilic → cooling → curing; estimate "ready in 9–14 days" with reasons | Fingerprint + Estimate card |
| 8 | Raju | Inspects: colour, smell, germination test 86% | Inspection saved; grade B | Grade badge "based on germination test + inspection" |
| 9 | Raju | Approves Ready for Harvest, pulls the tray | Final weight from load cell | `harvest 7.9 kg` |
| 10 | Sunita (admin) | Packages 3 bags, lists 2, keeps 1 for the society garden | Inventory moves, listing with price band | `/market` listing |
| 11 | Meera (buyer) | Scans the QR on a bag | Passport loads; Verify recomputes the chain | Seal: "Chain intact · N events" |
| 12 | Meera | Orders 5 kg | Order + stock update + passport event | Order status |
| 13 | Judge | We edit one event in the DB | Verify shows the break at that exact event | Red notch, no seal |

## W2: something goes wrong (the safety + anomaly story)
| # | Trigger | System does | Proof |
|---|---|---|---|
| 1 | Operator opens the lid during a stir | Firmware stops the motor < 100 ms, logs `fault: lid_open` | Fault on unit page + passport |
| 2 | Someone requests a 5 L spray | Device refuses (`over_cycle_cap`) | Refusal shown with reason |
| 3 | Temperature probe unplugged | Reads −127 °C → sent as null + `TEMP_SENTINEL` anomaly | Alert "Check probe wiring" |
| 4 | Wi-Fi drops 5 min (⭐) | Buffer fills, drains in order on reconnect | No gap in the chart |
| 5 | Simulated unit in Ghatkopar stalls (no heat for 24 h) | `STALLED` + recommendation | Fleet console flags it |

## W3: operator's day (`/ops`)
Morning: tasks sorted by urgency (faults → corrections → stir due → inspections). Each task: one sentence, one button, Hindi/Marathi line under it. Done tasks drop off with a short "logged" toast. End of day: "3 of 3 done".

## W4: society admin's month
`/s/PWI` overview → impact totals → "Download compliance pack (Nov 2026)" → PDF with weighed totals and links to every passport.
