---
doc: design-system
status: filled
last_updated: 2026-12-11
---
# CompostIQ design system
Skills in order: `frontend-design` (direction) → `charles-design-laws` (structure) → build → `charles-unslop` (audit) → `charles-ux-animation` (motion) → `charles-polish` → `npx impeccable detect <url>` clean → screenshot (`node tools/shoot.mjs`).

## 0. Direction (fill before any UI)
| | |
|---|---|
| Subject | Turning a society's kitchen waste into compost that can be proven: weighed, monitored, corrected, approved, sold |
| Audience | An operator on a cheap Android phone next to the bin (often Hindi/Marathi first); a society secretary at a desk; a nursery owner scanning a bag; a judge watching a 3-minute demo |
| Primary job | Operator: "what do I do now?" · Secretary: "are we compliant, and is it working?" · Buyer: "is this compost real and finished?" |
| Shell (D-12) | **The Bunker UI** (`~/bunker/apps/web`): neutral light base, Instrument Serif headlines, Allo sans, IBM Plex Mono, corner-bracket frames, dotted grids, proof chips, live tags, judge tour. Page-by-page mapping: `PROTOTYPE-UI-MAP.md` |
| World (for the one rich moment) | Kraft-paper compost bags with a rubber-stamped batch number, a soil thermometer, a lab report sheet, seed-germination trays |
| Character | Calm, exact, premium product. Bunker's restraint with an ember accent for compost heat |
| Signature moment (the ONE rich thing) | **The Batch Passport.** A kraft label carrying the batch's temperature curve as a single ink line ("the fingerprint"). Tap **Verify**: the browser walks the chain and the events tick down the margin, then a round ink seal stamps in: "Chain intact · 214 events · sealed 12 Jan". If tampered, the line breaks visibly at the bad event. Nothing else in the app animates beyond hover/press |
| Concept line | "Every kilo, proven." |
| **Product-specific rule** | **Measured vs estimated must look different everywhere.** Measured values: solid ink lines, plain numbers. Estimates: dashed lines in the estimate colour, a small "Estimate" tag, and a range ("9–14 days"), never a single bare number. This is a hard rule (PRD NFR-04) |

## 1. Anti-slop rules (hard rules; breaking one needs a DECISIONS entry)
Source: murphmaxxing "20 UI tricks to fix AI slop" (checked 30 Nov 2026) + unslop/impeccable audits.
1. No purple-by-default, no gradients (backgrounds or text), no glows or coloured shadows, no blobs/orbs.
2. One neutral background tinted toward the product's world; one accent on < 5% of the screen (primary button, selection, one key number).
3. Depth = a surface one step lighter + hairline border at 6–10% opacity.
4. No emoji in UI; one line-icon set, one size, one stroke; icons only where they explain.
5. No pill badge above the headline, no stat banner, no unsourced reviews/user counts/stars.
6. Copy says what it does, for whom. Banned: seamless, unlock, supercharge, revolutionize, all-in-one, AI-powered, "!".
7. Left-align; don't centre everything. Product or one real visual on the right.
8. One filled primary button per screen, ≤ 1 quiet secondary; 44–48 px tall.
9. Sentence case; no tiny ALL-CAPS labels.
10. Not Inter by default. Headings weight 400–500; hierarchy from size. Don't accent one word in a headline. (Ideas: Instrument Sans, DM Sans — warm; Geist, IBM Plex Sans — technical; Newsreader for one large headline.)
11. 4-pt spacing: 4, 8, 12, 16, 24, 32, 48, 64, 96. Sections 80–128 px apart on landing pages.
12. Radius by size: 4–6 tags · 8–10 buttons/inputs · 12–16 cards; nested = outer − padding.
13. Numbered markers only for real sequences. Every number sits next to what it measures, with a source.
14. No icon tile on every card; each card says one specific thing.
15. Nothing moves on its own. One easing curve `cubic-bezier(0.22, 1, 0.36, 1)`; 120–180 ms hover/press; 300–500 ms enter; respect reduced motion.
16. Put the richness in one or two product-specific moments; keep nav, buttons and text quiet.

## 2. Tokens (CSS variables in `apps/web/src/app/globals.css`, mapped into Tailwind v4 `@theme`)

### Colour (light only, like Bunker): Bunker tokens, re-valued per `PROTOTYPE-UI-MAP.md §2`
| Token | Value | Use |
|---|---|---|
| `--bg` | `#fafafa` | Page |
| `--surface` / `--surface-2` | `#ffffff` / `#f4f4f5` | Cards / insets |
| `--ink` / `--ink-muted` | `#09090b` / `#5f6068` | Text, measured lines |
| `--hairline` / `--hairline-strong` | ink 7% / 13% | Borders, frames |
| `--brand` = `--signal` | `#C2410C` ember (hover `#9A3412`, soft 6%) | Primary button, focus ring, live core-temperature line, judge tour |
| `--stamp` | `#7C2D12` | Passport seal |
| `--good` | `#0f7b4b` | Pass, in band, chain intact |
| `--warn` | `#8A6A00` ochre | Stir due, too wet/dry, DRILL banner |
| `--risk` | `#c2261b` | Fault, broken chain, too hot |
| `--estimate` | `#3F5A86` slate | Every estimate: dashed lines, "Estimate" tag |
| `--sim` | `#71717A` | "Simulated" / "Replay" chip |
| `--kraft` | `#EFE6D6` | Passport label only |
Phase colours: mesophilic `--warn` · thermophilic `--brand` · cooling `--estimate` · curing/ready `--good`.

### Type (Bunker's)
| Role | Font | Size |
|---|---|---|
| Display headlines (`.h-xl`, `.h-lg`, page H1) | Instrument Serif 400, tracking −0.015 to −0.02em | 44–88 / 38–68 px clamp |
| Body, UI | Allo (variable, ROND 12) | 16 px (17 at md), line 1.6 |
| Eyebrows, labels, codes, readings, hashes, kg, °C | IBM Plex Mono, tabular | 12–14 px |
Indian number format via `Intl.NumberFormat('en-IN')`. Units always shown. Hashes shortened `a3f9…7c21` with copy.

### Space, shape, layout
- Spacing: 4, 8, 12, 16, 24, 32, 48, 64, 96 only.
- Radius: Bunker's `--radius` 10 px scale; passport label 4 px.
- Max width 1200 px; 12 columns. Batch page: fingerprint chart spans 8 cols, side rail (estimate, recommendation, stage) 4 cols. Mobile: one column, actions pinned to the bottom (thumb zone).

### Motion
- Bunker's motion set as is (`fade-up`, `reveal`, `stamp-in`, `dg-fill`, wires). One easing: `--ease: cubic-bezier(0.22, 1, 0.36, 1)`. Hover/press 150 ms (press scale 0.98). Enter 300 ms (opacity + 6 px y).
- **Verify sequence (the only rich motion):** events tick down the margin at 18 ms each (capped at 1.2 s total, then the rest at once), the fingerprint line draws left to right once, then the seal stamps (Bunker `stamp-in`, 220 ms, rotated −4°). Broken chain: the line stops at the bad event, a red notch appears, no seal.
- Live gauges update with a 200 ms number roll (tabular, no bounce). Nothing loops or pulses on its own. Reduced motion: everything appears instantly.

## 3. Screens
| Route | Who | One purpose | Primary action |
|---|---|---|---|
| `/ops` | Operator (phone) | Today's tasks for my unit(s), most urgent first | The task's own action ("Approve spray 900 ml", "Log 1.2 kg dry leaves", "Start inspection") |
| `/units/[id]` | Operator, admin | Is this unit healthy right now? | "Stir now" (quiet secondary: "Open batch") |
| `/b/[code]` | Operator, admin | Where is this batch and what next? | Stage action when allowed ("Move to curing") |
| `/s/[society]` | Society admin | Is everything working, are we compliant? | "Download compliance pack" |
| `/market` | Buyer | Find finished compost near me | "Order" |
| `/p/[code]` | Anyone (QR) | Can I trust this bag? | "Verify" |
| `/fleet` | Platform admin | Which units need attention? | Row click → unit |
| `/login` | All | Sign in (demo: pick a role) | "Continue" |

## 4. Components
| Component | Notes |
|---|---|
| `Fingerprint` | Temperature over batch life: core (ink, solid), ambient (muted, thin), phase bands (surface-2 fills, labelled once), stir dots, spray drops, correction markers; estimate continuation (dashed `--estimate`) to the predicted ready range |
| `LiveGauge` | Number + unit + band bar (target band shaded), "last reading 12 s ago" under it |
| `EstimateCard` | "Estimate" tag, range in large mono, 3–5 reasons, model version in small text, "Harvest needs an inspection" footnote |
| `RecommendationCard` | What, how much, formula with inputs on tap, Approve / Dismiss |
| `CorrectionOutcome` | before → after with the delta, outcome word (improved / no change / worse) |
| `StageRail` | open → active → curing → ready → harvested → packaged; current filled, gates shown with a lock until met |
| `UnitChip` | code + kind badge (Real / Simulated / Replay) + online dot |
| `Passport` + `ChainVerify` + `Seal` | Signature moment (§0) |
| `GradeBadge` | A/B/C + "based on: lab report / germination test / inspection" |
| `TaskCard` (ops) | One task, one big button (48 px), plain verb, Hindi/Marathi line underneath when set |

## 5. Accessibility
WCAG 2.2 AA. Touch targets ≥ 44 px (48 on `/ops`). Charts have a text summary ("Core temperature peaked at 58 °C on day 4; now 31 °C, 2 °C above ambient") and a data table toggle. Colour is never the only signal (estimate = dashed + tag; fault = icon + word). Keyboard focus visible (accent ring, 2 px). Language switch on `/ops` (EN / हिंदी / मराठी).
