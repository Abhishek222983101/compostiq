# ml/

Offline model fitting. Nothing here runs in the deployed app: the engine in `packages/engine` is pure TypeScript.

| File | What |
|---|---|
| `export_sim.mts` | Exports 40 simulated 30-day batches from the same simulator the app uses (`data/sim_batches.json`) |
| `fit_greybox.py` | Fits k₂₀ per batch, takes the median, computes conformal residuals on held-out batches. Standard library only |
| `report.md` | The last run's numbers, with the plain statement that this is **simulated data only** |
| `out/maturity-fit.json` | Machine-readable result |

Run: `cd packages/engine && npx tsx ../../ml/export_sim.mts` (adjust the output path) then `python3 ml/fit_greybox.py`.
Real batches from the unit replace the simulated ones in `data/recorded/` once they exist, and only then does the page `/model` change its banner.
