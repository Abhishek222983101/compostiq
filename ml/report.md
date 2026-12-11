# ml/report.md: maturity model fit (simulated data only)

**This is not validation.** The simulator and the model share assumptions, so agreement is expected. Real batches with a germination test are needed before any claim about accuracy.

| Item | Value |
|---|---|
| Fit set / calibration set | 20 / 20 simulated batches, 30 days each |
| k₂₀ fitted per batch, median | 0.0126 per day |
| k₂₀ spread, 10th to 90th percentile | 0.0066 to 0.0172 |
| Engine default k₂₀ | 0.022 (initial value, flagged to verify) |
| Conformal 90 % half-width on progress | ±0.227 (held-out simulated batches, after day 3) |
| Days-to-85 % error, mean and sd | n/a (the 85 % mark was not reached in 30 simulated days) |

Reading: the fitted k₂₀ (0.0126) is below the engine default (0.022). The label here is the simulator's own fraction of substrate consumed, not a measured maturity, so this only shows the model can follow the simulator. The engine keeps its default, with a wide range (spread ×0.9 to ×1.12, widened ×1.5 for batches younger than 3 days), until real batches exist.

How to recompute: `cd packages/engine && npx tsx ../../ml/export_sim.mts` (point its output at `ml/data/sim_batches.json`), then `python3 ml/fit_greybox.py`.
