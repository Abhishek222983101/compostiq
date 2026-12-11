"use client";
import Link from "next/link";
import { Check, TriangleAlert } from "lucide-react";
import { Panel, DataTag, ErrorState, Skeleton } from "@/components/kit";
import { useLive, ago } from "@/lib/ui/live";
import { useNow } from "@/lib/ui/now";
import { cn } from "@/lib/utils";

type S = { db_ms: number; events: number; readings: number; units: { code: string; kind: string; status: string; last_seen_at: string | null; interval_s: number }[]; quarantined_24h: number; last_ingest: string | null; as_of: string };
export function StatusClient() {
  const { data, error, refresh } = useLive<S>("/api/data/status", 10000);
  const now = useNow(10000);
  if (error && !data) return <ErrorState what="status" onRetry={() => refresh()} />;
  if (!data) return <Skeleton className="h-64" />;
  const stale = (u: S["units"][number]) => !u.last_seen_at || now - new Date(u.last_seen_at).getTime() > Math.max(900, 6 * u.interval_s) * 1000;
  const bad = data.units.filter(stale).length;
  const ok = data.db_ms < 1500 && bad === 0;
  return (
    <>
      <div className={cn("flex items-center justify-between rounded-lg border p-5 md:p-7", ok ? "border-good/30 bg-good-soft" : "border-warn/40 bg-warn-soft")}><p className="font-display text-[40px] leading-none md:text-[56px]">{ok ? "All systems running." : `${bad} unit${bad === 1 ? "" : "s"} quiet.`}</p><DataTag at={data.as_of} /></div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Units" pad={false}><ul className="divide-y divide-hairline">{data.units.map((u) => <li key={u.code} className="flex items-center gap-3 px-4 py-3">{stale(u) ? <TriangleAlert className="size-4 text-warn" aria-label="quiet" /> : <Check className="size-4 text-good" aria-label="reporting" />}<Link href={`/units/${u.code}`} className="font-mono text-[14px] text-signal underline-offset-4 hover:underline">{u.code}</Link><span className="ml-auto flex items-center gap-3"><DataTag kind={u.kind === "real" ? "live" : "sim"} /><span className="font-mono text-[12.5px] text-muted-foreground">{u.last_seen_at ? ago(u.last_seen_at) : "never"}</span></span></li>)}</ul></Panel>
        <Panel title="Services" pad={false}><ul className="divide-y divide-hairline">{[["Neon Postgres", `reachable · ${data.db_ms} ms`], ["Signed ingest", `last reading ${data.last_ingest ? ago(data.last_ingest) : "never"}`], ["Quarantine, 24 h", `${data.quarantined_24h} rejected requests`], ["Passport chains", `${data.events.toLocaleString("en-IN")} events across all batches`], ["Readings stored", data.readings.toLocaleString("en-IN")]].map(([k, v]) => <li key={k} className="flex items-center gap-3 px-4 py-3"><Check className="size-4 text-good" aria-hidden /><span className="text-[15px]">{k}</span><span className="ml-auto font-mono text-[12.5px] text-muted-foreground">{v}</span></li>)}</ul></Panel>
      </div>
      <p className="mt-4 flex flex-wrap gap-2 font-mono text-[12px] text-muted-foreground"><Link href="/api/data/status" className="underline underline-offset-4">/api/data/status</Link><Link href="/api/data/fleet" className="underline underline-offset-4">/api/data/fleet</Link></p>
    </>
  );
}
