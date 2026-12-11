# packages/engine

Pure TypeScript, no I/O, no framework. Imported by the web app, the simulator and the tools. 58 tests.

| File | What |
|---|---|
| `chain.ts`, `hash.ts` | The passport: canonical JSON, SHA-256 hash chain, `verifyChain` (same bytes in Node and the browser) |
| `signing.ts` | Device request signature (HMAC-SHA256 over unit, timestamp and body hash), ±300 s window |
| `contracts.ts` | Zod schemas for ingest and the estimate/recommendation/anomaly shapes |
| `calibrate.ts` | Raw to °C, %, kg; DS18B20 sentinels (85, −127) become null with a flag |
| `phase.ts` | Hourly resample, phase detector with 3 h agreement, 55 °C pathogen run |
| `maturity.ts` | Haug-style effective days, progress, mass-loss nudge, range and reasons (`greybox-v0.1`) |
| `anomaly.ts` | Rules with a suggested action each |
| `moisture.ts`, `stir.ts` | W = M(t−m)/(1−t), D = M(m−t)/(t−d), caps, stir schedule |
| `safety.ts`, `safety-vectors.json` | Interlock table shared with the C++ firmware (19 vectors) |
| `market.ts` | Germination index, grade from evidence, price band, buyer match with reasons, CO₂e range |
| `simulate.ts` | Deterministic grey-box compost simulator |

`pnpm --filter @ciq/engine test`
