# sim/

The simulator is **inside the app** (`apps/web/src/lib/server/sim.ts`) so every simulated reading travels the same signed ingest path a real unit uses: HMAC check, sequence check, calibration, anomaly rules, passport hours. The physics lives in `packages/engine/src/simulate.ts` (a grey-box heat and moisture model, deterministic per seed).

This package only holds a keep-alive runner:

```bash
APP_URL=https://compostiq.vercel.app CRON_SECRET=<secret> pnpm sim     # pokes /api/cron/sim every 30 s
node apps/web/scripts/sim-tick.mts                                      # or tick once from a terminal (needs .env)
```

Units are also ticked whenever someone opens a page that polls `/api/data/fleet`, and by the GitHub Action `.github/workflows/sim-tick.yml` every 10 minutes.
Simulated units are labelled **Simulated** everywhere. A unit becomes real with `node tools/provision-unit.mjs PWI-A --real`, which also stops its simulation.
