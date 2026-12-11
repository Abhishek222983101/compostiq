import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { PageHeader, Section, ProofChip, LinkButton, CodeBlock } from "@/components/kit";
import { CornerFrame } from "@/components/ui/CornerFrame";

const GH = "https://github.com/Abhishek222983101/compostiq/blob/main";
type Page = { title: string; eyebrow: string; lead: string; flow: { name: string; sub: string }[]; bullets: { h: string; p: string }[]; criteria: { line: string; proof: { label: string; href: string } }[]; code?: { title: string; code: string }; cta: { href: string; label: string } };
const PAGES: Record<string, Page> = {
  unit: {
    eyebrow: "How it works · the unit", title: "Safe hardware at the edge, signed readings out.", lead: "An ESP32 reads two temperature probes, a moisture sensor and a load cell every minute, signs the batch and sends it. A safety state machine owns the pump and the stirrer, and can refuse the server.",
    flow: [{ name: "Probes", sub: "core + ambient, moisture, weight" }, { name: "ESP32", sub: "median filter, sentinel guard" }, { name: "Safety FSM", sub: "lid · caps · tank · stall" }, { name: "Sign", sub: "HMAC-SHA256 + seq" }, { name: "Ingest", sub: "verify · order · quarantine" }],
    bullets: [{ h: "Readings you can trust", p: "DS18B20 values of 85 °C (power-on) and −127 °C (disconnected) are never stored as temperatures. Each reading is a median of five." }, { h: "Interlocks in the unit", p: "Lid open stops the motor within 100 ms. Spray is capped at 1.5 L a cycle and 3 L a day. An empty tank, a hot core or no network all refuse a spray. Every output is off at boot." }, { h: "Offline is safe", p: "Offline, the unit keeps stirring on schedule and never sprays. The server asks again after it reconnects, and a gap is refused with the sequence number to resend from." }, { h: "One table, two languages", p: "The same 19 safety vectors run against the TypeScript engine and the C++ firmware, so the drill page and the unit cannot disagree." }],
    criteria: [{ line: "D1 Real sensor data", proof: { label: "Live unit", href: "/units/PWI-A" } }, { line: "D2 Safe operation, interlocks, limits", proof: { label: "Safety drill", href: "/drill" } }, { line: "D3 Stirring at intervals, alerts", proof: { label: "Operator tasks", href: "/ops" } }, { line: "D6 Disconnected, stale, faulty sensors", proof: { label: "Alerts", href: "/units/PWI-B" } }],
    code: { title: "ingest request", code: 'POST /api/device/ingest\nx-ciq-unit: PWI-A\nx-ciq-timestamp: 1796995200\nx-ciq-signature: v1=HMAC_SHA256(secret, unit + "." + ts + "." + sha256(body))' }, cta: { href: "/drill", label: "Run the safety drill" },
  },
  engine: {
    eyebrow: "How it works · the engine", title: "Phase from the curve. Maturity as a range. Maths you can read.", lead: "Pure TypeScript, tested, with no hidden calls. Every output that is an estimate is labelled as one, shown as a range, and comes with its reasons and model version.",
    flow: [{ name: "Calibrate", sub: "raw → °C, %, kg" }, { name: "Phase", sub: "3 h agreement" }, { name: "Maturity", sub: "range + reasons" }, { name: "Anomalies", sub: "each with an action" }, { name: "Recommend", sub: "water or dry matter" }],
    bullets: [{ h: "Moisture maths", p: "Water to add: W = M(t − m)/(1 − t). Dry leaves to add: D = M(m − t)/(t − d). Derived from the mass balance, capped, and shown on the card with its inputs." }, { h: "Maturity, honestly", p: "A Haug-style temperature factor accumulates effective days; mass loss nudges the speed; the spread gives a range. Its constants are flagged to verify, and the model says so in its own reasons." }, { h: "Pathogen window", p: "Core at 55 °C or above for 3 days in one run is shown as met or not met. A batch that never got hot is never called pathogen-free." }, { h: "Nothing hidden", p: "No LLM is in the control path. The Python side only fits constants offline on simulated batches and says that plainly." }],
    criteria: [{ line: "D4 Water quantity, re-check after mixing", proof: { label: "Correction loop", href: "/correct" } }, { line: "D5 Maturity estimate labelled as an estimate", proof: { label: "A live estimate", href: "/b/PWI-A-0042" } }, { line: "D6 Anomaly detection", proof: { label: "Rules and tests", href: `${GH}/packages/engine/tests/rules.test.ts` } }, { line: "D12 Impact with estimates labelled", proof: { label: "Impact", href: "/impact" } }],
    code: { title: "an estimate", code: '{ "kind": "estimate", "model_version": "greybox-v0.1",\n  "days_to_ready": { "low": 4, "mid": 10, "high": 16 },\n  "reasons": [ "Core stayed at 55 °C or above for 4.7 days...", "Mass is down 27 %...", "Heat is 6.9 °C above ambient..." ] }' }, cta: { href: "/model", label: "Read the model card" },
  },
  passport: {
    eyebrow: "How it works · the passport", title: "A history anyone can check, not just us.", lead: "Every event in a batch's life is chained to the one before it by a hash. Edit any event and the chain breaks at that exact one, and your browser can show it.",
    flow: [{ name: "Event", sub: "intake, reading hour, stir, spray…" }, { name: "Canonical JSON", sub: "sorted keys" }, { name: "SHA-256", sub: "with the previous hash" }, { name: "Chain", sub: "append-only table" }, { name: "QR on the bag", sub: "opens the passport" }],
    bullets: [{ h: "Readings commit to the chain", p: "Each hour a summary event carries min, max, mean and the SHA-256 of that hour's raw rows, so the data behind the curve is bound to the passport." }, { h: "Append-only in the database", p: "A trigger rejects UPDATE and DELETE on the event table. Even an administrator who disables it still cannot hide the edit: verification fails at that event." }, { h: "The same code in your browser", p: "The verifier is the server's own chain code, tested to produce byte-identical hashes in Node and the browser." }, { h: "Not blockchain", p: "No tokens, no fees, no network. Public timestamp anchoring of the head hash is future scope." }],
    criteria: [{ line: "D7 Unique ID and the full journey", proof: { label: "A sealed passport", href: "/p/PWI-A-0041" } }, { line: "D8 Stages and operator approval", proof: { label: "Stage gates", href: "/b/GKP-B-0004" } }, { line: "D9 Quality claims backed by evidence", proof: { label: "Grade and evidence", href: "/market" } }],
    code: { title: "hash rule", code: 'hash_n = SHA-256( hash_(n-1) + "\\n" + canonical({ batch, seq, ts, type, actor, payload }) )' }, cta: { href: "/p/PWI-A-0041?verify=1", label: "Verify a passport" },
  },
};
export function generateStaticParams() { return Object.keys(PAGES).map((slug) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const p = PAGES[(await params).slug]; return { title: p ? p.title : "How it works" }; }

export default async function How({ params }: { params: Promise<{ slug: string }> }) {
  const p = PAGES[(await params).slug];
  if (!p) notFound();
  return (
    <>
      <PageHeader eyebrow={p.eyebrow} title={p.title} actions={<LinkButton href={p.cta.href}>{p.cta.label}</LinkButton>}>{p.lead}</PageHeader>
      <Section>
        <CornerFrame tone="dark" label="" className="rounded-xl p-5 md:p-8"><ol className="relative grid gap-3 md:grid-cols-5">{p.flow.map((f, i) => <li key={f.name} className="relative rounded-lg border border-white/20 bg-white/[0.05] p-4"><span className="font-mono text-[11.5px] text-white/45">{i + 1}</span><p className="mt-1 text-[18px]">{f.name}</p><p className="font-mono text-[12.5px] text-white/60">{f.sub}</p>{i < p.flow.length - 1 && <span aria-hidden className="absolute -right-3 top-1/2 hidden -translate-y-1/2 text-white/40 md:block">→</span>}</li>)}</ol></CornerFrame>
        <div className="mt-8 grid gap-5 md:grid-cols-2">{p.bullets.map((b) => <div key={b.h} className="rounded-xl border border-hairline bg-surface p-6"><h3 className="font-display text-[30px] leading-none">{b.h}</h3><p className="mt-3 text-[16.5px] leading-7 text-muted-foreground">{b.p}</p></div>)}</div>
        {p.code && <div className="mt-8"><CodeBlock title={p.code.title} code={p.code.code} /></div>}
        <h2 className="font-display mt-14 text-[40px] leading-none">Problem-statement lines this covers</h2>
        <ul className="mt-6 divide-y divide-hairline rounded-lg border border-hairline bg-surface">{p.criteria.map((c) => <li key={c.line} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><span className="flex items-center gap-3 text-[16px]"><Check className="size-4 text-good" aria-hidden />{c.line}</span><ProofChip href={c.proof.href} label={c.proof.label} /></li>)}</ul>
        <p className="mt-6 text-[15px] text-muted-foreground">See every line on the <Link href="/proofs" className="text-signal underline underline-offset-4">proof wall</Link>.</p>
      </Section>
    </>
  );
}
