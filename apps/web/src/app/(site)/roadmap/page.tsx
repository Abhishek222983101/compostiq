import type { Metadata } from "next";
import { PageHeader, Section, DataTag, ProofChip } from "@/components/kit";

export const metadata: Metadata = { title: "Roadmap" };
const GH = "https://github.com/Abhishek222983101/compostiq/blob/main/docs/03-SYSTEM/VISION-ARCHITECTURE.md";
const COLS = [
  { tag: <DataTag kind="live" />, title: "Built", sub: "Runs on this site today", items: ["Signed ingest with replay, gap and timestamp checks", "Phase detection, maturity range with reasons, anomaly rules", "Moisture maths, approval, interlocked command, ten-minute re-check", "Hash-chained batch passport, QR, browser verification, tamper demo", "Inspection with germination index, grade from evidence, stage gates", "Bags, listings, suggested buyers with reasons, orders, internal reuse", "Society dashboard, impact, compliance pack (print and CSV)", "Four roles checked on the server, society isolation", "Safety table shared by TypeScript and C++ firmware"] },
  { tag: <DataTag kind="sim" />, title: "Simulated now", sub: "Works, on labelled simulated data", items: ["Five of the six units in two societies", "The unit's sensors until the hardware is on the table", "Fault injection: unplug probe, dry spell, offline, load-cell glitch", "Compost model fitted on simulated batches (Python, offline)", "Demo buyers, demo societies, a placeholder price band"] },
  { tag: <DataTag kind="future" />, title: "Future scope", sub: "Designed in the vision document", items: ["Secure element (ATECC608B) signing, MQTT and over-the-air updates", "4G modem option for basements, solar and battery", "Public timestamp anchoring of passport heads", "Real login (phone OTP) with row-level security and an auditor role", "Filing straight to the CPCB portal, UPI payments, delivery logistics", "Survival model on many real batches, contamination vision, a data-grounded copilot", "Other vendors' machines feeding the same passport", "Carbon reporting under a registry method"] },
];
export default function Roadmap() {
  return (
    <>
      <PageHeader eyebrow="Roadmap" title="Built today. Simulated now. Next." actions={<ProofChip href={GH} label="The full vision document" />}>Nothing here is faked. Each item says whether it runs, runs on simulated data, or is future scope.</PageHeader>
      <Section>
        <div className="grid gap-5 lg:grid-cols-3">{COLS.map((c) => (
          <section key={c.title} className="rounded-xl border border-hairline bg-surface p-6"><div className="flex items-center justify-between"><h2 className="font-display text-[40px] leading-none">{c.title}</h2>{c.tag}</div><p className="mt-2 text-[14.5px] text-muted-foreground">{c.sub}</p>
            <ul className="mt-5 space-y-3 text-[15.5px] leading-6">{c.items.map((i) => <li key={i} className="flex gap-3"><span className="mt-2.5 h-px w-3 shrink-0 bg-ink" aria-hidden />{i}</li>)}</ul></section>))}</div>
      </Section>
    </>
  );
}
