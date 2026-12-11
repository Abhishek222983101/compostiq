"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, X } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Marquee } from "@/components/ui/marquee";
import { Eyebrow } from "./Frame";
import { DataTag, ProofChip, btn } from "@/components/kit";
import { Terminal } from "./Terminal";
import { DotGrid } from "@/components/ui/DotGrid";
import { CornerFrame } from "@/components/ui/CornerFrame";
import { cn } from "@/lib/utils";
import { REPO } from "@/components/site/SiteFooter";

const APP = process.env.NEXT_PUBLIC_APP_URL ?? "https://compostiq.vercel.app";
const USED = ["ESP32", "DS18B20", "HX711 load cell", "INA219", "PlatformIO", "Next.js", "Neon Postgres", "SHA-256 hash chain", "HMAC-SHA256", "Haug compost kinetics", "Conformal intervals", "Python", "SWM Rules 2026", "FCO 1985", "EPA composting guide"];

export function SectionHead({ eyebrow, title, sub, center }: { eyebrow: string; title: string; sub?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-[900px] text-center" : "max-w-[900px]"}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="h-lg text-balance">{title}</h2>
      {sub && <p className={cn("lead mt-5 max-w-[48ch]", center && "mx-auto")}>{sub}</p>}
    </div>
  );
}

export function UsedMarquee() {
  return (
    <section aria-label="What CompostIQ is built with" className="border-t border-hairline">
      <div className="mx-auto flex w-full max-w-[1200px] items-center gap-6 border-x border-hairline py-5 pl-5 md:pl-10">
        <p className="hidden shrink-0 text-[13px] text-muted-foreground md:block">What we actually use</p>
        <div className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          <Marquee pauseOnHover className="[--duration:44s] [--gap:0.75rem] p-0">
            {USED.map((n) => <span key={n} className="inline-flex items-center rounded-full border border-hairline bg-surface px-3.5 py-1.5 font-mono text-[12.5px] whitespace-nowrap">{n}</span>)}
          </Marquee>
        </div>
      </div>
    </section>
  );
}

/* ---------------- three load-bearing walls ---------------- */
function Wall({ eyebrow, title, text, children, chips, href, cta }: { eyebrow: string; title: string; text: string; children: React.ReactNode; chips: { href: string; label: string }[]; href: string; cta: string }) {
  return (
    <CornerFrame label="" className="flex flex-col border border-hairline p-6 md:p-7">
      <p className="relative font-mono text-[13px] text-muted-ink">{eyebrow}</p>
      <h3 className="font-display relative mt-1 text-[44px] leading-none">{title}</h3>
      <p className="relative mt-4 text-[17px] leading-[1.6]">{text}</p>
      <div className="relative mt-5 rounded-lg border border-hairline bg-surface p-4 font-mono text-[13.5px]">{children}</div>
      <div className="relative mt-5 flex flex-wrap gap-2">{chips.map((c) => <ProofChip key={c.label} href={c.href} label={c.label} />)}</div>
      <Link href={href} className={cn(btn.primary, "relative mt-auto h-12 w-full justify-center text-[15px]")} style={{ marginTop: 24 }}>{cta} <ArrowRight className="size-4" /></Link>
    </CornerFrame>
  );
}
const Row = ({ k, v, tone }: { k: string; v: string; tone?: "ok" | "no" | "est" }) => (
  <p className={cn("flex items-center justify-between rounded-md border px-3 py-1.5", tone === "no" ? "border-risk/40 bg-risk-soft" : tone === "est" ? "border-dashed border-estimate bg-estimate-soft" : "border-hairline")}>
    <span>{k}</span><span className={cn(tone === "ok" && "text-good", tone === "no" && "text-risk", tone === "est" && "text-estimate", !tone && "text-muted-ink")}>{v}</span>
  </p>
);
export function Walls() {
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Wall eyebrow="Where the waste is" title="The unit" text="A real ESP32 bin with temperature, moisture, weight, a lid switch and a water tank. It signs every reading and can refuse the server." href="/how/unit" cta="See how the unit works"
        chips={[{ href: "/drill", label: "Safety drill" }, { href: "/units/PWI-A", label: "Live unit" }]}>
        <div className="grid gap-1.5"><Row k="stir while lid open" v="refused" tone="no" /><Row k="spray 5 L" v="refused: cap" tone="no" /><Row k="spray 0.9 L" v="ok" tone="ok" /><Row k="power cut → boot" v="all outputs off" tone="ok" /></div>
      </Wall>
      <Wall eyebrow="What it means" title="The engine" text="Phase from the temperature curve, moisture maths from a formula, maturity from a compost model. Every estimate is a range with reasons." href="/how/engine" cta="See how the engine thinks"
        chips={[{ href: "/model", label: "Model card" }, { href: "/b/PWI-A-0042", label: "A live batch" }]}>
        <div className="grid gap-1.5"><Row k="phase" v="cooling" /><Row k="ready in" v="9 to 14 days" tone="est" /><Row k="why" v="3 reasons shown" /><Row k="moisture" v="W = M(t−m)/(1−t)" /></div>
      </Wall>
      <Wall eyebrow="Why anyone should believe it" title="The passport" text="Every event is chained to the one before it by a hash. Edit anything and Verify shows the exact event where the chain breaks." href="/how/passport" cta="See how the passport works"
        chips={[{ href: "/verify", label: "Verify tool" }, { href: "/p/PWI-A-0041", label: "A sealed batch" }]}>
        <div className="grid gap-1.5"><Row k="#1 batch_opened" v="a3f9…7c21" /><Row k="#2 intake" v="c41e…02bd" /><Row k="#3 readings_hour" v="09d7…a8f0" /><Row k="edit #2 →" v="breaks at #2" tone="no" /></div>
      </Wall>
    </div>
  );
}

/* ---------------- judge path ---------------- */
const STEPS = [
  ["Live", "/live", "The fleet, right now"], ["Batch", "/b/PWI-A-0042", "Phase and estimate"], ["Correct", "/correct", "Too dry, fixed, re-checked"], ["Drill", "/drill", "Lid opens, motor stops"],
  ["Passport", "/p/PWI-A-0041", "Verify the chain"], ["Market", "/market", "Grade and buyers"], ["Society", "/s/PWI", "Totals and compliance"], ["Proofs", "/proofs", "Every PS line, a link"],
] as const;
export function JudgePath() {
  return (
    <div>
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([t, href, sub], i) => (
          <li key={t}>
            <Link href={href} className="group flex h-full items-center gap-4 rounded-xl border border-hairline bg-surface p-4 transition-colors duration-150 hover:border-ink/40 lg:flex-col lg:items-start lg:gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full border border-hairline-strong font-mono text-[15px] group-hover:border-brand group-hover:text-brand">{i + 1}</span>
              <span><span className="block text-[17px] font-medium">{t}</span><span className="block text-[14.5px] leading-5 text-muted-ink">{sub}</span></span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-wrap items-center gap-5">
        <Link href="/live?tour=1" className={btn.primary + " h-12 px-6 text-[15px]"}>Start the judge tour <ArrowRight className="size-4" /></Link>
        <p className="text-[16px] text-muted-ink">About three minutes. Every step opens a real page.</p>
      </div>
    </div>
  );
}

/* ---------------- why now ---------------- */
export function WhyNow() {
  const src = `${REPO}/blob/main/docs/01-BUSINESS/RESEARCH.md`;
  return (
    <div>
      <SectionHead eyebrow="Why now" title="One rule, thousands of societies." />
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <article className="rounded-2xl border border-hairline-strong bg-surface p-6 md:p-8">
          <div className="flex flex-wrap gap-2">{["MoEFCC", "SWM Rules 2026"].map((b) => <span key={b} className="rounded-full border border-ink bg-ink px-3 py-1 font-mono text-[13px] text-white">{b}</span>)}</div>
          <h3 className="font-display mt-5 text-[34px] leading-[1.05]">Process wet waste on site, and report it.</h3>
          <ul className="mt-4 space-y-2 text-[17px] leading-7 text-muted-ink">
            <li>In force from 1 April 2026 (notified 27 January 2026).</li>
            <li>Residential societies are named in the definition. Meeting any one test is enough.</li>
          </ul>
          <blockquote className="mt-4 space-y-3 border-l-2 border-ink pl-4 text-[15.5px] leading-6 text-ink">
            <p>&ldquo;&lsquo;bulk waste generator&rsquo; covers the entities, given below, if they satisfy at least one of the following criterion; (i) buildings with floor area of 20,000 sq.m. or above; or (ii) water consumption of 40000 litres per day; or (iii) solid waste generation of 100 kg per day&rdquo; <span className="text-muted-ink">(Rule 3(1)(i); entity (c): &ldquo;Residential societies&rdquo;)</span></p>
            <p>&ldquo;make necessary arrangements to collect and process wet waste or horticulture waste if applicable, generated by them, in a decentralised manner through composting or biomethanation or any other approved technology&rdquo; <span className="text-muted-ink">(Rule 6(c))</span></p>
            <p>&ldquo;submit annual returns by 30th June every year on the centralised online portal&rdquo; <span className="text-muted-ink">(Rule 6(h))</span></p>
          </blockquote>
          <p className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[14.5px] text-muted-ink"><span>Verbatim from the Gazette of India, 27 Jan 2026.</span><ProofChip href={src} label="Sources and checks" /></p>
        </article>
        <article className="rounded-2xl border border-hairline-strong bg-surface p-6 md:p-8">
          <div className="flex flex-wrap gap-2">{["BMC", "Hindustan Times"].map((b) => <span key={b} className="rounded-full border border-ink bg-ink px-3 py-1 font-mono text-[13px] text-white">{b}</span>)}</div>
          <h3 className="font-display mt-5 text-[34px] leading-[1.05]">Mumbai started enforcing in June.</h3>
          <ul className="mt-4 space-y-2 text-[17px] leading-7 text-muted-ink">
            <li>Rollout starts 1 June 2026 in S ward and N ward, then spreads in phases.</li>
            <li>The machines exist. What is missing is proof: how much went in, did it compost, is it finished, can a buyer trust it.</li>
          </ul>
          <blockquote className="mt-4 space-y-3 border-l-2 border-ink pl-4 text-[15.5px] leading-6 text-ink">
            <p>&ldquo;The set-up will be implemented from June 1 in S-Ward (Bhandup, Powai, Vikhroli) and N-Ward (Ghatkopar East and West). It will subsequently be carried forward across the city in phases.&rdquo;</p>
            <p>&ldquo;It is estimated that 4,860 societies in BMC&rsquo;s jurisdiction fall in the BWG category.&rdquo;</p>
          </blockquote>
          <p className="mt-3 text-[13.5px] leading-5 text-muted-ink">Other outlets that day print 4,680, so treat the count as approximate.</p>
          <p className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[14.5px] text-muted-ink"><span>Hindustan Times, 22 May 2026, Hepzi Anthony.</span><ProofChip href={src} label="Sources and checks" /></p>
        </article>
      </div>
      <p className="mt-8 text-[17px] text-muted-ink">The law asks for processing and returns. Nobody hands societies the proof. <Link href="/proofs" className="text-signal underline underline-offset-4">See what we prove</Link></p>
    </div>
  );
}

/* ---------------- the one rule ---------------- */
export function OneRule() {
  const list = (items: { ok: boolean; t: string }[]) => <ul className="mt-4 space-y-3 text-[17px]">{items.map((x) => <li key={x.t} className="flex items-start gap-3">{x.ok ? <Check className="mt-1 size-4 shrink-0 text-good" /> : <X className="mt-1 size-4 shrink-0 text-risk" />}<span>{x.t}</span></li>)}</ul>;
  return (
    <div>
      <SectionHead eyebrow="The one rule" title="Measure. Don't claim." />
      <div className="mt-10 grid items-stretch gap-4 lg:grid-cols-[1fr_1.1fr_1fr]">
        <div className="rounded-xl border border-hairline bg-surface p-6"><p className="font-mono text-[13px] text-muted-ink">1 · the unit</p>{list([{ ok: true, t: "Weighs every intake" }, { ok: true, t: "Signs every reading" }, { ok: true, t: "Refuses unsafe commands" }])}</div>
        <div className="rounded-xl border border-brand/40 bg-brand-soft p-6"><p className="font-mono text-[13px] text-brand">the passport</p><ul className="mt-4 space-y-3 text-[17px]">{["Every event is chained", "Estimates are labelled", "Simulated data is marked"].map((t) => <li key={t} className="flex gap-3"><span className="mt-2 size-2 shrink-0 bg-brand" aria-hidden />{t}</li>)}</ul></div>
        <div className="rounded-xl border border-hairline bg-surface p-6"><p className="font-mono text-[13px] text-muted-ink">3 · the human</p>{list([{ ok: true, t: "Approves the spray" }, { ok: true, t: "Inspects, approves the harvest" }, { ok: false, t: "Cannot edit history" }])}</div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2"><ProofChip href="/p/PWI-A-0041" label="Tamper demo" /><ProofChip href="/drill" label="Interlock drill" /><ProofChip href="/proofs" label="Honesty tests" /></div>
    </div>
  );
}

/* ---------------- plug in ---------------- */
export function PlugIn() {
  const tabs = [
    { id: "ingest", label: "ingest", code: `# signed readings from any unit (HMAC-SHA256 over the body)\ncurl -X POST ${APP}/api/device/ingest \\\n  -H "x-ciq-unit: PWI-A" -H "x-ciq-timestamp: $(date +%s)" \\\n  -H "x-ciq-signature: v1=<hmac>" -d @readings.json\n# wrong signature, replay or gap → 401 / 409, set aside, never stored` },
    { id: "passport", label: "passport", code: `# the whole history of a batch, public\ncurl ${APP}/api/p/PWI-A-0041 | jq '.chain | length'\n\n# check it from a terminal, no trust in us needed\nnode tools/verify.mjs PWI-A-0041` },
    { id: "model", label: "estimate", code: `curl ${APP}/api/data/batch/PWI-A-0042 | jq '.state.estimate'\n# { "kind": "estimate", "days_to_ready": {"low":4,"mid":10,"high":15},\n#   "reasons": [ ... 3+ ... ], "model_version": "greybox-v0.1" }` },
  ];
  return (
    <div>
      <SectionHead eyebrow="Plug any machine in" title="Any compost unit can send us signed readings." sub="The passport is not tied to our hardware. Other vendors' machines feeding the same chain is future scope." />
      <div className="mt-10"><Terminal tabs={tabs} /></div>
      <ol className="mt-6 grid gap-4 text-[16px] text-muted-ink md:grid-cols-3">
        <li><span className="text-signal">1.</span> <b className="text-ink">Send.</b> Signed readings, every minute.</li>
        <li><span className="text-signal">2.</span> <b className="text-ink">Run.</b> Phase, estimate, anomalies, recommendations.</li>
        <li><span className="text-signal">3.</span> <b className="text-ink">Prove.</b> Every batch gets a public passport. <DataTag kind="future" /></li>
      </ol>
    </div>
  );
}

const QA = [
  { q: "Is the sensor data real?", a: "One unit is a real ESP32 build with real probes once its batch is running; until the hardware is on the table the whole fleet is simulated and says so. Every simulated or replayed value carries a grey Simulated or Replay tag, everywhere it appears. The live chip in the header says which one you are looking at." },
  { q: "How do you know the moisture reading is right?", a: "The sensor is calibrated against oven-dried samples (five points, r² stored with the calibration), and every correction is re-measured ten minutes later. The before and after go into the passport, so a drifting sensor shows up as corrections that don't improve." },
  { q: "Why a range, not “81 % ready”?", a: "No single test says a compost is finished. The problem statement itself says estimates must be labelled. We show a range in days, the reasons behind it, and the model version, and a person still has to inspect before harvest." },
  { q: "Small bins don't get hot. Now what?", a: "True. The engine shows when the 3-day, 55 °C pathogen window was not met and says not to call the batch pathogen-free. Cooler batches still compost, more slowly, with a wider range." },
  { q: "What stops someone faking data?", a: "Signatures stop edits in transit and in the database. Cross-checks (weight against intake, heat against the phase) and inspections stop physical tricks, like a probe in a cup of warm water." },
  { q: "Is this blockchain?", a: "No. A hash chain, the same idea as git, makes edits visible. There are no tokens, no fees and no network to join. Public timestamp anchoring is on the roadmap." },
  { q: "What is built, and what is future scope?", a: "Everything marked Built on the roadmap runs on this site. Secure element, MQTT, firmware updates, 4G, real login, portal filing, UPI and vendor integrations are future scope and are labelled that way." },
];
export function Faq() {
  return (
    <Accordion className="w-full">
      {QA.map((x) => (
        <AccordionItem key={x.q} value={x.q} className="border-hairline">
          <AccordionTrigger className="py-6 text-left text-[19px] font-medium hover:no-underline">{x.q}</AccordionTrigger>
          <AccordionContent className="pb-6 text-[17px] leading-7 text-muted-ink">{x.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export function FinalCta() {
  const examples = [{ label: "PWI-A-0041", value: "PWI-A-0041" }, { label: "GKP-B-0003", value: "GKP-B-0003" }, { label: "a batch still curing", value: "GKP-B-0004" }];
  return (
    <div className="relative overflow-hidden rounded-xl bg-ink px-6 py-16 text-bg md:px-16 md:py-24">
      <DotGrid className="text-white/[0.14]" size={16} />
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[640px] -translate-x-1/2 rounded-full bg-[var(--brand)]/30 blur-[120px]" />
      <span className="absolute left-5 top-4 font-mono text-[12px] tracking-wide text-white/45">[ open a passport ]</span>
      <div className="relative mx-auto max-w-[760px] text-center">
        <h2 className="font-display mx-auto max-w-[15ch] text-[44px] leading-[1.02] text-balance md:text-[80px]">Is this compost really finished?</h2>
        <p className="mx-auto mt-5 max-w-[46ch] text-[17px] leading-7 text-white/70">Type a batch code, or scan the bag. You get its whole story, and you can check it yourself.</p>
        <form action="/verify" method="get" className="mx-auto mt-10 flex max-w-[600px] flex-col gap-2 rounded-lg border border-white/15 bg-white/[0.06] p-2 backdrop-blur sm:flex-row">
          <label htmlFor="cta-code" className="sr-only">Batch code</label>
          <input id="cta-code" name="code" required autoComplete="off" spellCheck={false} defaultValue="PWI-A-0041" placeholder="PWI-A-0041" pattern="[A-Z]{3}-[A-Z]-[0-9]{4}"
            className="h-12 min-w-0 flex-1 rounded-md bg-transparent px-4 font-mono text-[16px] text-white placeholder:text-white/40 outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]" />
          <button type="submit" className={btn.primary + " h-12 shrink-0 px-6 text-[15px]"}>Open the passport <ArrowRight className="size-4" /></button>
        </form>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[14px] text-white/55">
          <span>Try</span>
          {examples.map((e) => <Link key={e.value} href={`/p/${e.value}`} className="rounded-full border border-white/15 px-3 py-1 font-mono text-[13px] text-white/80 transition-colors hover:border-white/40 hover:text-white">{e.label}</Link>)}
        </div>
        <Link href="/roadmap" className="mt-10 inline-flex items-center gap-1.5 text-[15px] text-white/70 underline-offset-4 hover:text-white hover:underline">See what is built and what is future scope <ArrowUpRight className="size-4" /></Link>
      </div>
    </div>
  );
}
