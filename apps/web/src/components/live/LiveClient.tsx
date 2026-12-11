"use client";
import { useState } from "react";
import { Panel, Stat, DataTag, CopyButton, CodeBlock, Tabs, ErrorState } from "@/components/kit";
import { FleetMap } from "./FleetMap";
import { useLive, ago, type FleetData } from "@/lib/ui/live";
import { cn } from "@/lib/utils";

type Feed = { items: { at: string; kind: string; unit: string; text: string }[]; as_of: string };
const KIND_TAB = [{ id: "all", label: "All" }, { id: "command", label: "Commands" }, { id: "correction", label: "Corrections" }, { id: "anomaly", label: "Alerts" }, { id: "passport", label: "Passport" }];

export function LiveClient() {
  const { data, error, stale } = useLive<FleetData>("/api/data/fleet", 20000);
  const { data: feed } = useLive<Feed>("/api/data/feed", 15000);
  const [tab, setTab] = useState("all");
  const t = data?.totals;
  const items = (feed?.items ?? []).filter((i) => tab === "all" || i.kind === tab);
  const APP = process.env.NEXT_PUBLIC_APP_URL ?? "https://compostiq.vercel.app";
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Wet waste weighed" value={t ? `${t.wet_in_today_kg} kg` : "–"} sub="at intake, last 30 days" tag={<DataTag at={data?.as_of} stale={stale} />} />
        <Stat label="Active batches" value={t ? String(t.active_batches) : "–"} sub="across both societies" />
        <Stat label="Corrections, 7 days" value={t ? `${t.improved_today}/${t.corrections_today}` : "–"} sub="improved on re-check / made" />
        <Stat label="Open alerts" value={t ? String(t.open_alerts) : "–"} sub="warnings and faults, each with a suggested action" />
      </div>
      <div className="mt-6">{error && !data ? <ErrorState what="the fleet" /> : <FleetMap data={data} />}</div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <Panel title="Live log" right={<DataTag at={feed?.as_of} />} pad={false}>
          <div className="border-b border-hairline px-4 py-3"><Tabs tabs={KIND_TAB} value={tab} onChange={setTab} /></div>
          <ul tabIndex={0} aria-label="Live log, newest first" className="max-h-[520px] divide-y divide-hairline overflow-y-auto focus-visible:outline-2 focus-visible:outline-brand" aria-live="polite">
            {items.length === 0 && <li className="px-4 py-8 text-center text-[15px] text-muted-foreground">Nothing here yet.</li>}
            {items.map((i, k) => (
              <li key={`${i.at}-${k}`} className="flex items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0"><p className="truncate text-[15px]"><span className="font-mono text-[13px] text-muted-foreground">{i.unit}</span>  {i.text}</p><p className="font-mono text-[11.5px] text-muted-foreground">{i.kind}</p></div>
                <span className="shrink-0 font-mono text-[12px] text-muted-foreground">{ago(i.at)}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Be the next reading" right={<span className="font-mono text-[12px] text-muted-foreground">[ send it yourself ]</span>} tone="tint">
          <p className="text-[16px] leading-7 text-muted-foreground">Any unit with a secret can send signed readings. Wrong signature, a replay or a gap gets a 401 or 409 and lands in quarantine, never in a batch.</p>
          <ol className="mt-4 space-y-2 text-[15px]"><li><span className="text-signal">1.</span> Provision a unit: <code className="font-mono text-[13px]">node tools/provision-unit.mjs PWI-A</code></li><li><span className="text-signal">2.</span> Sign and send: <code className="font-mono text-[13px]">node tools/sign-sample.mjs PWI-A</code></li><li><span className="text-signal">3.</span> Watch it land in the log within a minute.</li></ol>
          <div className="mt-4"><CodeBlock title="ingest" code={`curl -X POST ${APP}/api/device/ingest \\\n  -H "x-ciq-unit: PWI-A" -H "x-ciq-timestamp: $TS" \\\n  -H "x-ciq-signature: v1=$SIG" -d @readings.json`} /></div>
          <div className="mt-3"><CopyButton text={`${APP}/api/device/ingest`} label="Copy endpoint" /></div>
        </Panel>
      </div>
      <p className={cn("mt-4 font-mono text-[12px] text-muted-foreground")}>Every unit on this page is simulated unless it carries the ember Live tag.</p>
    </>
  );
}
