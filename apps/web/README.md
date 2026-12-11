# apps/web

The CompostIQ app: Next.js 16 (App Router) + React 19 + Tailwind 4, on the Bunker shell (see `docs/03-SYSTEM/PROTOTYPE-UI-MAP.md`).

| Path | What |
|---|---|
| `src/app/(site)/` | Pages: landing, live, units, batches, correct, drill, passport, verify, market, society, impact, fleet, status, model, roadmap, proofs, docs, how/* |
| `src/app/api/` | Route handlers: signed device ingest, read APIs, commands, corrections, inspections, orders, drill, cron |
| `src/components/` | UI: `ui/` primitives, `kit/` Bunker kit (Panel, Stat, DataTag, ProofChip…), `landing/`, `app/` (chart, gauge, estimate card), feature folders |
| `src/lib/server/` | Server only: db, ingest, chain-db, state (engine recompute), corrections, sim, auth guards, crypto, rate limit |
| `src/lib/session.ts` | Signed role cookie (Web Crypto HMAC) |
| `db/schema.sql` | The schema, idempotent, with the append-only triggers |
| `scripts/` | `db-push.mts`, `db-seed.mts`, `sim-tick.mts` |
| `tests/` | Vitest: session cookie, database guarantees, signed-ingest integration (live Neon, throwaway unit) |
| `e2e/` | Playwright: security and isolation, flows, axe accessibility, mobile overflow |

```bash
pnpm install && cp .env.example .env     # fill DATABASE_URL, SESSION_SECRET, UNIT_SECRET_KEY, CRON_SECRET
pnpm db:push && pnpm db:seed             # schema + seed data (simulated, labelled)
pnpm dev                                 # http://localhost:3000
pnpm test && pnpm e2e                    # unit/integration, then Playwright against the running app
```
