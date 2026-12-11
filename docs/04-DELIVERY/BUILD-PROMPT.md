# Build prompt: CompostIQ prototype (QUASAR 5.0, PS02 Waste Management)

Paste the block below at the start of a build session in `~/quasar-compostiq`. Run `/model sonnet` first. Change only the **last three lines** (SETUP, BUDGET, Current phases). Security, safety, testing and docs are built into the loop, so you don't add them per session.

| `Current phases:` line | What happens |
|---|---|
| `Current phases: Q0-Q1` | Q0 and Q1, every sub-phase, in order |
| `Current phases: Q6` | All of Q6 |
| `Current phases: Q4.2-Q4.4` | Sub-phases 4.2 through 4.4 |
| `Current phases: M1` | The M1 cut line: Q0, Q1, Q2, Q3, Q4, Q5, Q6, Q8, Q11, skipping what's ticked |
| `Current phases: next` | The first unticked sub-phase in PROTOTYPE-BUILD-PLAN, to the end of that phase |
| `Current phases: all remaining` | Everything unticked except Q12, to the end of Q13 |
| `Current phases: Q12.3-Q12.4` | Firmware work. Run it with the hardware lead at the bench (the FIRMWARE rules switch on) |

**Recommended sessions (small context each; `/clear` between them, since the notebook carries the context):**
| Session | Line | ~Time | Ends with |
|---|---|---|---|
| A | `Current phases: Q0-Q1` | 6 h | Bunker shell ported and re-tokened, DB + seed + simulator running |
| B | `Current phases: Q2-Q3` | 8 h | Ingest, passport chain and engine; all tests green; **Opus review at the end** (switch `/model opus` for 2.6 and 3.5) |
| C | `Current phases: Q4-Q5` | 8 h | Landing + live fleet on sim data, deployed |
| D | `Current phases: Q6, Q8, Q11` | 10 h | Batch page, passport, proofs, roadmap → **M1 deck screens (17 Dec)** |
| E | `Current phases: Q7, Q9` | 8 h | Correction loop + safety drill (sim first, real unit when Q12 is ready) |
| F | `Current phases: Q10, Q13` | 7 h | Market, impact, compliance, polish, production deploy → **M2 (10 Jan)** |
| HW | `Current phases: Q12.x` | parallel | Firmware sessions with R2 |

---

```
You are building the CompostIQ prototype in ~/quasar-compostiq for QUASAR 5.0 (VPPCOE&VA, Mumbai),
PS02 Waste Management. CompostIQ: a smart compost unit + platform. The unit (ESP32: core and ambient
temperature, moisture, weight, lid, tank, pump, stirrer) sends HMAC-signed readings; the app detects the
compost phase, estimates maturity as a labelled range with reasons, recommends and applies moisture
corrections safely and re-checks them, and turns every batch into a hash-chained Batch Passport that
anyone can verify from a QR code. Market, impact and compliance sit on top. 1 real unit + 5 simulated
units (labelled) across 2 societies. The UI is the Bunker shell (~/bunker/apps/web) re-tokened with an
ember accent. Goal: every PS02 demand works and has a proof that opens, every vision module is visible
as Built / Simulated / Future, it looks like a polished product, and it ships to a public Vercel link.

SOURCE OF TRUTH (read only what the current sub-phase cites; search with graft/rg, don't load whole files):
- docs/00-START-HERE.md, docs/04-DELIVERY/CURRENT-STATE.md, docs/04-DELIVERY/OPEN-QUESTIONS.md
- docs/04-DELIVERY/PROTOTYPE-BUILD-PLAN.md   phases Q0–Q13, sub-phases, acceptance (live checklist)
- docs/03-SYSTEM/PROTOTYPE-ARCHITECTURE.md   scope ladder, PS coverage, architecture, engine, trust, labels
- docs/03-SYSTEM/PROTOTYPE-UI-MAP.md         every page/section mapped from Bunker, tokens, port procedure
- docs/03-SYSTEM/ref-bunker/*.png            the look to match (side-by-side checks)
- docs/03-SYSTEM/DATA-MODEL.md · HARDWARE.md · DESIGN-SYSTEM.md (§1 hard rules)
- docs/02-PRODUCT/PRD.md (FR ids) · docs/02-PRODUCT/WORKFLOWS.md (demo journeys = e2e scripts)
- docs/04-DELIVERY/DECISIONS.md              locked choices (D-xx); don't reverse one without a new entry
- docs/04-DELIVERY/SCENARIOS.md              SC-xx test scenarios
Never load VISION-ARCHITECTURE.md or docs/01-BUSINESS/* for coding. SYSTEM-ARCHITECTURE.md and
BUILD-PLAN.md are reference only (D-14). If code and docs disagree, fix one of them before going on.

PHASES TO RUN: the "Current phases:" line below. Expand it into the ordered sub-phases from
PROTOTYPE-BUILD-PLAN and work through all of them without waiting for me.

LOOP FOR EVERY SUB-PHASE:
1. PLAN (3 lines): goal, files to touch, the acceptance check from the plan, the SC-xx scenarios it
   covers. Mark guesses [ASSUMED] and verify them before building on them.
2. VERIFY THE GROUND: check every library API against the installed version (node_modules types or
   Context7). For Bunker components, read the real file in ~/bunker/apps/web before porting it; copy,
   don't redraw. Load the claude-api skill before any src/lib/llm/* code. Never call an API from memory.
3. BUILD: smallest correct change, production quality. TypeScript strict. src/lib/engine is pure and
   unit-tested; components only render. Honesty rules are code, not copy:
   - every estimate carries kind:"estimate", a range, ≥3 reasons and a model version; the UI shows it
     dashed slate with an "Estimate" tag, never as a single number
   - every simulated/replayed/demo/drill value carries its DataTag everywhere it appears
   - numbers (FCO limits, prices, model constants, CO₂e factors) come only from data/*.json with a
     source and "verified" flag; unverified → OPEN-QUESTIONS row
   - batch_events is append-only; drill events never enter a batch chain
   No new dependency without checking gzip size and licence; first-load JS on / ≤ 200 KB gz.
4. TEST (must actually run and pass; short output):
   - pnpm vitest run --reporter=dot   (engine, chain, ingest, honesty, db, role tests)
   - pnpm lint && pnpm typecheck && pnpm build
   - pnpm e2e for UI sub-phases (Playwright + axe: happy path, keyboard-only, error state)
   - firmware: pio test -e native (safety FSM) when firmware/ changed
   - full suite stays green; LLM_MODE=fixture always.
5. SEE IT (UI sub-phases): pnpm dev, then node tools/shoot.mjs docs/screens/q<phase> <changed routes> light
   (desktop 1440 + mobile 390). LOOK at them next to the matching docs/03-SYSTEM/ref-bunker/ shot:
   same spacing, frames, type scale and rhythm; ember instead of blue; no leftover Bunker words.
   Check DESIGN-SYSTEM §1. Run charles-unslop on what you see; at phase end run
   npx impeccable detect http://localhost:3000<route>. Fix, re-shoot.
6. ATTACK IT (every sub-phase that adds a route, a write, an input or a device path). Switch roles:
   you are (a) someone on the internet with curl, (b) a signed-in Operator who wants Society-admin
   or another society's data, (c) a stolen or cloned unit, (d) a careless operator at the bin.
   Ask what you can forge, replay, read, change, escalate or make the hardware do. Minimum checks:
   - ingest: bad signature, replayed seq, seq gap, stale/future timestamp, oversized body, malformed
     JSON, unknown unit → rejected + quarantined, constant-time compare, rate-limited
   - passport: any edited event fails Verify at that exact seq; no route can UPDATE/DELETE events
   - roles: every server action and route handler calls requireRole(); the role cookie is signed and
     httpOnly/secure/sameSite; changing it by hand fails; Operator of PWI cannot read or act on GKP
     (IDOR test by id); public routes (/, /p, /verify, /proofs) leak no internal data
   - commands: no route can send a spray above the caps or a stir longer than the max; expired
     commands are never delivered; device refusals are shown, never retried blindly
   - inputs: inspection notes, batch codes, CSV/PDF export and photo upload are treated as data
     (escaped output, type + size limits, no SVG/HTML upload, filenames never trusted)
   - secrets: never in code, logs, responses, client bundles or screenshots; unit secrets only
     AES-GCM encrypted at rest (UNIT_SECRET_KEY from .env)
   Any new path → add a row to docs/04-DELIVERY/SCENARIOS.md with a test, then back to step 3.
7. SECURITY PASS (automatic, no need to ask):
   - after any new dependency: supply-chain-risk-auditor on the change; pnpm audit --prod
   - at the end of Q2, Q7, Q10 and Q13: insecure-defaults:audit on apps/web, a static-analysis:
     semgrep-scan (mode important-only), and sharp-edges on src/lib/engine/chain.ts + ingest +
     auth helpers; at phase end differential-review on the phase's diff. Fix real findings, record
     false positives with the reason in DECISIONS.
   - headers set (CSP without unsafe-inline scripts where possible, frame-ancestors none,
     Referrer-Policy, X-Content-Type-Options); no stack traces to the client.
8. HARDEN: loading, empty and error states with a plain message and a way out (keep the user's input);
   keyboard path; aria-live for live readings and Verify results; reduced motion; 44 px targets
   (48 on /ops); stale data shows its age; offline/replay fallbacks work.
9. RECORD: tick the sub-phase in PROTOTYPE-BUILD-PLAN with date + evidence (test counts, screenshot
   paths, measured latency, security findings fixed); update CURRENT-STATE (real / simulated / fixture /
   mocked, honestly), DECISIONS, OPEN-QUESTIONS, SCENARIOS, CHANGELOG, content/proofs.json when a PS
   proof becomes real. At phase end: 3–6 line SESSION-LOG entry, docs/state.json, the status table in
   00-START-HERE, `graft build .`
10. COMMIT per the SETUP line: feature-sized plain messages, one per sub-phase (or per phase if tiny).
   Before the first commit check `git config user.email` is a GitHub noreply address; never commit
   with any other identity. Never commit .env*, .secrets/, data/recorded/*.raw. Push and deploy only
   if SETUP says so; after a deploy, curl the live route and run one smoke check.
Then go straight to the next sub-phase.

FIRMWARE RULES (only when the phase is Q12 or touches firmware/):
- outputs default OFF at boot and on reset; every actuator goes through the safety FSM; caps come
  from NVS config with hard maxima compiled in
- never run the pump without water in the tank or the motor without the lid switch wired; no mains
  wiring by the agent: 12 V side only; tell the hardware lead what to wire, they do it
- the unit secret lives only in NVS and .env, never in source or serial logs
- after any FSM change: pio test -e native green, then the HARDWARE.md §6 interlock sheet on the bench

PHASE GATE (all must hold before the next phase):
- vitest, lint, typecheck, build, e2e (UI phases), native firmware tests (firmware phases) green
- the phase's acceptance checks ran, evidence in PROTOTYPE-BUILD-PLAN
- ATTACK IT done for every new route/input; security pass done where step 7 says; no open high finding
- screenshots reviewed next to ref-bunker and fixed; impeccable detect clean on changed routes
- CURRENT-STATE honest; nothing mocked or simulated is labelled real or "proven" on /proofs
- a 5-line status to me: built · proven (numbers + paths) · still simulated/fixture/unverified ·
  live URL (if any) · next phase

TOKEN RULES:
- graft map → graft ask / skeleton / callers → read line ranges. Don't re-read files you just wrote.
- jq slices of data/*.json, never cat whole files. Short test output; full output only for failures.
- Explore subagent (model haiku) for wide searches; no other subagents unless a phase says so.
- Library docs via Context7. Exa only for a fact a sub-phase needs (max 5 queries per session).
- Opus only for the reviews the plan names (2.6, 3.5) and a final review in Q13.

LIVE LLM BUDGET: the BUDGET line. 0 means fixture mode only. Recording (LLM_MODE=record) only for
inputs the plan names; count calls; stop and ask before exceeding it.

STOP AND ASK ONLY WHEN:
- a step needs something only I have (Neon/Vercel/GitHub access, an API key, hardware, an
  OPEN-QUESTIONS decision such as Q-01, Q-04, Q-13)
- the LLM budget would be exceeded
- a test can only pass by weakening a security property, a safety interlock, an honesty rule,
  DESIGN-SYSTEM §1 or the bundle budget
- an acceptance check fails after 3 honest attempts (say what you tried, with the numbers)
- a security finding is high severity and the fix changes a documented design
Otherwise pick the documented default, mark it [ASSUMED] in DECISIONS and keep going.

NEVER:
- invent numbers, quotes, sources, prices, FCO limits or model constants; quotes on the landing page
  are copied verbatim from the cited source or left out
- show an estimate as a measurement, or simulated/demo data without its label
- call a live LLM or any paid API outside an approved recording step
- read or print .env or .secrets/*, put keys in code, docs, logs or screenshots, or write a private key
- delete files outside what the current sub-phase creates without asking; never git push --force,
  reset --hard or rewrite history
- copy code from ~/bunker beyond the files PROTOTYPE-UI-MAP §6 lists; never touch ~/bunker itself
- add AI attribution to the app UI, README credits or contributors
- energise hardware in a way the FIRMWARE RULES forbid

STYLE: plain language in docs and status; exact numbers and evidence over adjectives.

SETUP: remote=<none | github url>  vercel=<not linked | linked>  commit=<local | local+push | off>  attribution=<co-authored-by trailer | none>
BUDGET: 0 live LLM calls
Current phases: Q0-Q1
```

---

## One-time setup (before session A)
Type these in Claude Code with the leading `!` so they run on your machine and the values never enter the chat.

1. **Neon database URLs** (after creating the Neon project):
   ```
   ! printf 'DATABASE_URL=%s\nDATABASE_URL_UNPOOLED=%s\nLLM_MODE=fixture\n' 'PASTE_POOLED' 'PASTE_DIRECT' > ~/quasar-compostiq/.env && chmod 600 ~/quasar-compostiq/.env
   ```
2. **App secrets** (cookie signing + unit-secret encryption), generated locally:
   ```
   ! printf 'SESSION_SECRET=%s\nUNIT_SECRET_KEY=%s\n' "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" >> ~/quasar-compostiq/.env
   ```
3. **Git identity** (personal repo, noreply only):
   ```
   ! cd ~/quasar-compostiq && git config user.name "<your GitHub name>" && git config user.email "<id>+<user>@users.noreply.github.com"
   ```
4. Optional before session C: `! cd ~/quasar-compostiq && gh repo create <name> --private --source . --push` and `! cd ~/quasar-compostiq/apps/web && vercel link`, then set the env vars in Vercel and update the SETUP line.
5. Before session HW: the unit secret comes from `node tools/provision-unit.mjs PWI-A` (Q2.1); the hardware lead pastes it into the firmware's NVS setup, never into source.

## How this differs from the three earlier prompts
| Earlier prompt | CompostIQ prompt | Why |
|---|---|---|
| NiryatIQ: build loop + golden tests, no attack step | Same loop **plus** ATTACK IT and an automatic SECURITY PASS with the Trail of Bits skills | Signed data, roles and a hash chain are the product; they have to survive someone trying |
| Q-Day drill: attacker step for one contract | Four attacker roles: internet, escalating operator, cloned unit, careless operator at the bin | The threats here are web, multi-tenant, device and physical |
| Bridgify: 12 display modes, push + deploy every sub-phase | Light + mobile screenshots compared to the Bunker reference shots; push/deploy only when SETUP says | Matching the Bunker look is the visual bar; deploy rights are your call |
| NiryatIQ: one paid API under a budget | `BUDGET: 0` by default; the AI is our own engine | Nothing paid is needed for PS02 |
| None had hardware | FIRMWARE RULES: boot-safe outputs, FSM-only actuators, native tests, bench interlock sheet, no mains by the agent | Real pump and motor next to real people |
| Phase numbers P0–P8 | Q0–Q13 + milestone shortcut `M1` | M1 is the deck-screens cut line for 17 Dec |
