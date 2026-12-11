# ml/report.md: maturity model fit (simulated data only)

**This is not validation.** The simulator and the model share assumptions, so agreement is expected. Real batches with a germination test are needed before any claim about accuracy.

| Item | Value |
|---|---|
| Fit set / calibration set | 20 / 20 simulated batches, 30 days each |
| k₂₀ fitted per batch, median | 0.0126 per day |
| k₂₀ spread, 10th to 90th percentile | 0.0066 to 0.0172 |
| Engine default k₂₀ | 0.022 (chosen for a realistic 2 to 4 week batch; the simulator's own substrate model runs faster) |
| Conformal 90 % half-width on progress | ±0.227 (held-out simulated batches, after day 3) |
| Days-to-85 % error, mean and sd | None and None days |

Reading: the fitted k₂₀ is above the engine default because the simulator consumes substrate quickly. The engine keeps the slower default and a wide range (`spread` ×0.9 to ×1.12 plus a ×1.5 widening on batches younger than 3 days) until real data exist. The fit script and its output live here so the number can be recomputed: `node` export, then `python3 ml/fit_greybox.py`.
