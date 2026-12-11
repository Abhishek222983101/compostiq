import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Section, Panel, DataTag, EmptyState, LinkButton } from "@/components/kit";
import { getFleet } from "@/lib/server/repo";
import { getSession } from "@/lib/server/auth";
import { phaseByKey } from "@/lib/phases";
import { ago } from "@/lib/ui/live";
import { sql } from "@/lib/server/db";

export const metadata: Metadata = { title: "Fleet" };
export const dynamic = "force-dynamic";
export default async function FleetPage() {
  const s = await getSession();
  if (!s || s.role !== "platform_admin") return (<><PageHeader eyebrow="Fleet console" title="Every unit, one table." /><Section><EmptyState title="Platform admin only" action={<LinkButton href="/login">Pick a role</LinkButton>}>The fleet console shows every society&apos;s units, their health and the ingest quarantine. Sign in as the platform admin.</EmptyState></Section></>);
  const [f, q] = await Promise.all([getFleet(), sql()`select unit, reason, count(*)::int n, max(received_at) as last from quarantine group by 1, 2 order by max(received_at) desc limit 12`]);
  return (
    <>
      <PageHeader eyebrow="Fleet console · platform admin" title="Which units need attention?" actions={<LinkButton href="/live">Live map</LinkButton>}>Health, last seen, faults and everything the ingest set aside. Simulated units are tagged everywhere.</PageHeader>
      <Section>
        <Panel title="Units" pad={false}><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-[14.5px]"><thead className="bg-surface-2 font-mono text-[12px] text-muted-foreground"><tr><th className="px-4 py-2.5">Unit</th><th>Kind</th><th>Status</th><th>Phase</th><th className="text-right">Core</th><th className="text-right">Moisture</th><th>Faults</th><th className="px-4 text-right">Last seen</th></tr></thead><tbody className="divide-y divide-hairline">{f.units.map((u) => <tr key={u.code}><td className="px-4 py-3 font-mono"><Link className="text-signal underline-offset-4 hover:underline" href={`/units/${u.code}`}>{u.code}</Link></td><td><DataTag kind={u.kind === "real" ? "live" : "sim"} /></td><td className={u.status === "online" ? "text-good" : u.status === "fault" ? "text-risk" : "text-muted-foreground"}>{u.status}</td><td>{u.phase ? phaseByKey(u.phase).label : "–"}</td><td className="text-right font-mono">{u.t_core?.toFixed(1) ?? "–"}</td><td className="text-right font-mono">{u.moisture?.toFixed(1) ?? "–"} %</td><td className="font-mono text-[12.5px]">{u.faults.join(", ") || "–"}</td><td className="px-4 text-right font-mono text-[12.5px] text-muted-foreground">{u.last_seen ? ago(u.last_seen) : "never"}</td></tr>)}</tbody></table></div></Panel>
        <Panel className="mt-6" title="Ingest quarantine" right={<span className="font-mono text-[12px] text-muted-foreground">rejected, never stored in a batch</span>} pad={false}>{(q as { unit: string; reason: string; n: number; last: string }[]).length === 0 ? <p className="p-5 text-[15px] text-muted-foreground">Nothing has been rejected. Try sending a bad signature to see it land here.</p> : <ul className="divide-y divide-hairline">{(q as { unit: string; reason: string; n: number; last: string }[]).map((r, i) => <li key={i} className="flex items-center justify-between px-4 py-3"><span className="font-mono text-[14px]">{r.unit ?? "unknown"} · {r.reason}</span><span className="font-mono text-[12.5px] text-muted-foreground">{r.n}× · {ago(r.last)}</span></li>)}</ul>}</Panel>
      </Section>
    </>
  );
}
