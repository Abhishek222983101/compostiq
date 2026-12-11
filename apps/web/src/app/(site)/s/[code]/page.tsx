import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, Section, Panel, Stat, DataTag, EmptyState, LinkButton } from "@/components/kit";
import { getSociety } from "@/lib/server/repo";
import { canSeeSociety, getSession } from "@/lib/server/auth";
import { FulfilButton, ReuseForm } from "@/components/market/SocietyActions";
import { stageLabel } from "@/components/app/types";
import { phaseByKey } from "@/lib/phases";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> { return { title: `Society ${(await params).code}` }; }

export default async function SocietyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[A-Z]{3}$/.test(code)) notFound();
  const s = await getSession();
  if (!s || !canSeeSociety(s, code) || s.role === "buyer") {
    return (<><PageHeader eyebrow="Society dashboard" title="This one is private to the society." /><Section><EmptyState title={s ? "That society isn't yours" : "Sign in first"} action={<LinkButton href="/login">Pick a role</LinkButton>}>{s ? `You are signed in as ${s.name}. A society's records are visible to its own operator and admin, and to the platform admin.` : "Sign in as the society admin to see totals, stock, orders and the compliance pack."}</EmptyState></Section></>);
  }
  const d = await getSociety(code);
  if (!d) notFound();
  const stock = d.bags.find((b) => b.status === "stock")?.g ?? 0;
  const bagsBy = Object.fromEntries(d.bags.map((b) => [b.status, b]));
  const admin = s.role !== "operator";
  const stockBatch = d.batches.find((b) => b.stage === "packaged" && (bagsBy.stock?.n ?? 0) > 0);
  return (
    <>
      <PageHeader eyebrow={`Society · ${d.society.ward} · ${d.society.city}`} title={`${d.society.name}: is it all working?`} actions={<><LinkButton href={`/s/${code}/compliance`}>Compliance pack</LinkButton><LinkButton href={`/api/compliance/${code}?format=csv`} variant="secondary">Download CSV</LinkButton></>}>Everything the society must report, from weighed records. Demo society, fictional name. Bulk waste generator status: {d.society.bwg_status}.</PageHeader>
      <Section>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Wet waste processed" value={`${d.processed_kg} kg`} sub="weighed at intake, all batches" tag={<DataTag kind="sim" />} />
          <Stat label="Compost produced" value={`${d.produced_kg} kg`} sub="weighed at harvest" />
          <Stat label="In stock" value={`${(stock / 1000).toFixed(1)} kg`} sub={`${bagsBy.stock?.n ?? 0} bags unsold`} />
          <Stat label="CO₂e avoided" value={`${d.co2e.low} to ${d.co2e.high} kg`} sub="an estimate, with its method on the Impact page" tag={<DataTag kind="estimate" />} />
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Panel title="Units" pad={false}><ul className="divide-y divide-hairline">{d.units.map((u) => <li key={u.code} className="flex items-center justify-between px-4 py-3"><Link href={`/units/${u.code}`} className="font-mono text-[14px] text-signal underline-offset-4 hover:underline">{u.code}</Link><span className="text-[14px] text-muted-foreground">{u.label}</span><DataTag kind={u.kind === "real" ? "live" : "sim"} /></li>)}</ul></Panel>
          <Panel title={`Open alerts${d.anomalies.length ? ` · ${d.anomalies.length}` : ""}`} pad={false}>{d.anomalies.length === 0 ? <p className="p-5 text-[15px] text-muted-foreground">No warnings or faults right now.</p> : <ul className="divide-y divide-hairline">{d.anomalies.map((a) => <li key={`${a.unit}${a.code}`} className="px-4 py-3"><p className="font-mono text-[13px] font-semibold text-warn">{a.unit} · {a.code}</p><p className="text-[14px] leading-6 text-muted-foreground">{a.suggested}</p></li>)}</ul>}</Panel>
        </div>
        <Panel className="mt-6" title="Batches" pad={false}><div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-[14.5px]"><thead className="bg-surface-2 font-mono text-[12px] text-muted-foreground"><tr><th className="px-4 py-2.5">Batch</th><th>Stage</th><th>Phase</th><th>Grade</th><th className="text-right">Finished</th><th className="px-4 text-right">Passport</th></tr></thead><tbody className="divide-y divide-hairline">{d.batches.map((b) => <tr key={b.code}><td className="px-4 py-3 font-mono"><Link className="text-signal underline-offset-4 hover:underline" href={`/b/${b.code}`}>{b.code}</Link></td><td>{stageLabel[b.stage]}</td><td>{b.phase ? phaseByKey(b.phase).label : "–"}</td><td>{b.grade ?? "–"}</td><td className="text-right font-mono">{b.final_mass_g ? `${(b.final_mass_g / 1000).toFixed(1)} kg` : "–"}</td><td className="px-4 text-right"><Link className="text-signal underline-offset-4 hover:underline" href={`/p/${b.code}`}>open</Link></td></tr>)}</tbody></table></div></Panel>
        <Panel className="mt-6" title="Orders and reuse" pad={false}>{d.orders.length === 0 ? <p className="p-5 text-[15px] text-muted-foreground">No orders yet.</p> : <ul className="divide-y divide-hairline">{d.orders.map((o) => <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"><span className="text-[15px]">{o.kind === "sale" ? "Sale" : "Internal reuse"} · {(o.qty_g / 1000).toFixed(1)} kg · <Link href={`/p/${o.batch}`} className="font-mono text-[13px] text-signal underline-offset-4 hover:underline">{o.batch}</Link></span>{o.status === "placed" && admin ? <FulfilButton id={o.id} /> : <span className="font-mono text-[12.5px] text-muted-foreground">{o.status}</span>}</li>)}</ul>}{admin && stockBatch && stock > 0 && <div className="border-t border-hairline p-4"><ReuseForm batch={stockBatch.code} maxG={stock} /></div>}</Panel>
      </Section>
    </>
  );
}
