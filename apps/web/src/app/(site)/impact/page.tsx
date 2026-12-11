import type { Metadata } from "next";
import { PageHeader, Section, Panel, Stat, DataTag, ProofChip } from "@/components/kit";
import { getImpact } from "@/lib/server/repo";

export const metadata: Metadata = { title: "Impact" };
export const dynamic = "force-dynamic";
export default async function Impact() {
  const d = await getImpact();
  const tot = (k: "processed_kg" | "produced_kg" | "sold_kg" | "reused_kg") => d.societies.reduce((a, s) => a + s[k], 0);
  const max = Math.max(1, ...d.months.map((m) => m.processed));
  return (
    <>
      <PageHeader eyebrow="Impact" title="What the societies composted, and what it made.">Totals are sums of weighed intake and harvest events, so each number can be traced to batch passports. CO₂e is an estimate and says how it was made.</PageHeader>
      <Section>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Wet waste processed" value={`${tot("processed_kg").toFixed(0)} kg`} sub="weighed at intake" tag={<DataTag kind="sim" />} />
          <Stat label="Compost produced" value={`${tot("produced_kg").toFixed(1)} kg`} sub="weighed at harvest" />
          <Stat label="Sold or reused" value={`${(tot("sold_kg") + tot("reused_kg")).toFixed(1)} kg`} sub={`${tot("sold_kg").toFixed(1)} sold · ${tot("reused_kg").toFixed(1)} reused`} />
          <Stat label="Batch passports" value={String(d.passports)} sub="each verifiable in a browser" />
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <Panel title="Wet waste processed by month" right={<DataTag kind="sim" />}>
            <ul className="space-y-3">{d.months.map((m) => <li key={m.month} className="grid grid-cols-[72px_1fr_72px] items-center gap-3 font-mono text-[13px]"><span className="text-muted-foreground">{m.month}</span><span className="h-3 rounded-full bg-surface-2"><span className="block h-full rounded-full bg-brand" style={{ width: `${(m.processed / max) * 100}%` }} /></span><span className="text-right">{m.processed.toFixed(0)} kg</span></li>)}</ul>
          </Panel>
          <div className="rounded-lg border border-dashed border-estimate bg-estimate-soft p-5"><DataTag kind="estimate" /><p className="mt-3 font-mono text-[13px] text-muted-foreground">Methane avoided, as CO₂e</p><p className="font-display text-[44px] leading-none text-estimate">{d.co2e.low} to {d.co2e.high} kg</p><p className="mt-3 text-[14px] leading-6 text-muted-foreground">{d.co2e.method}</p><p className="mt-2 text-[13.5px] text-warn">{d.co2e.verified ? "" : "Constants are not yet re-checked against the source text (Q-08). Treat as an order of magnitude."}</p></div>
        </div>
        <Panel className="mt-6" title="By society" pad={false}><div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-[14.5px]"><thead className="bg-surface-2 font-mono text-[12px] text-muted-foreground"><tr><th className="px-4 py-2.5">Society</th><th className="text-right">Processed</th><th className="text-right">Produced</th><th className="text-right">Sold</th><th className="px-4 text-right">Reused</th></tr></thead><tbody className="divide-y divide-hairline">{d.societies.map((s) => <tr key={s.code}><td className="px-4 py-3">{s.name} <span className="font-mono text-[12px] text-muted-foreground">{s.code}</span></td><td className="text-right font-mono">{s.processed_kg.toFixed(0)} kg</td><td className="text-right font-mono">{s.produced_kg.toFixed(1)} kg</td><td className="text-right font-mono">{s.sold_kg.toFixed(1)} kg</td><td className="px-4 text-right font-mono">{s.reused_kg.toFixed(1)} kg</td></tr>)}</tbody></table></div></Panel>
        <p className="mt-4 flex gap-2"><ProofChip href="/proofs" label="Totals equal the sum of passports (tested)" /></p>
      </Section>
    </>
  );
}
