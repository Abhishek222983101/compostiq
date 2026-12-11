"use client";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Panel, Stat, DataTag, ErrorState, EmptyState, Skeleton } from "@/components/kit";
import { FingerprintChart } from "@/components/app/FingerprintChart";
import { type UnitResp, kindTag } from "@/components/app/types";
import { PhaseGlyph } from "@/components/site/UnitChip";
import { phaseByKey } from "@/lib/phases";
import { useLive, ago } from "@/lib/ui/live";
import { useNow } from "@/lib/ui/now";
import { useMe } from "@/lib/ui/session";
import { post } from "@/lib/ui/api";
import { BAND } from "@ciq/engine";
import { cn } from "@/lib/utils";

function Gauge({ label, value, unit, band, sub }: { label: string; value: number | null; unit: string; band?: [number, number]; sub?: string }) {
  const out = value !== null && band && (value < band[0] || value > band[1]);
  return (
    <div className="rounded-lg border border-hairline bg-surface p-4">
      <p className="font-mono text-[12.5px] text-muted-foreground">{label}</p>
      <p className={cn("font-display mt-1 text-[44px] leading-none tabular-nums", out && "text-warn")}>{value === null ? "–" : value.toFixed(unit === "kg" ? 2 : 1)}<span className="ml-1 font-mono text-[15px] text-muted-foreground">{unit}</span></p>
      {band && value !== null && (<div className="mt-3"><div className="relative h-2 rounded-full bg-surface-2"><span className="absolute inset-y-0 rounded-full bg-good-soft ring-1 ring-good/30" style={{ left: `${band[0]}%`, width: `${band[1] - band[0]}%` }} /><span className="absolute -top-1 h-4 w-1 rounded-full bg-ink" style={{ left: `${Math.min(99, Math.max(0, value))}%` }} /></div><p className="mt-1 font-mono text-[11.5px] text-muted-foreground">band {band[0]} to {band[1]} %</p></div>)}
      {sub && <p className="mt-2 text-[13.5px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

export function UnitClient({ code }: { code: string }) {
  const { data, error, loading, refresh } = useLive<UnitResp>(`/api/data/unit/${code}`, 15000);
  const { can } = useMe();
  const now = useNow();
  const [busy, setBusy] = useState<string | null>(null);
  if (error && !data) return <ErrorState what={`unit ${code}`} onRetry={() => refresh()} />;
  if (loading || !data) return <div className="grid gap-3 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}</div>;
  const { unit, series, anomalies, commands, batch } = data;
  const last = [...series].reverse().find((r) => r.t_core !== null) ?? series[series.length - 1];
  const lastRead = series[series.length - 1];
  const st = batch?.state;
  const ph = phaseByKey(batch?.phase);
  const open = anomalies.filter((a) => !a.closed_at);
  const stale = unit.last_seen_at ? (now - new Date(unit.last_seen_at).getTime()) / 1000 > 3 * unit.interval_s : true;
  const act = async (kind: "stir" | "spray", body: object, label: string) => {
    setBusy(label);
    const r = await post(`/api/units/${unit.code}/commands`, { kind, ...body });
    if (r.ok) { toast.success(`${label} sent. The unit checks its own limits before acting.`); refresh(); }
    setBusy(null);
  };
  const inject = async (what: string, label: string) => { setBusy(label); const r = await post(`/api/units/${unit.code}/inject`, { what }); if (r.ok) { toast.success(`${label} injected on a simulated unit.`); refresh(); } setBusy(null); };
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <DataTag kind={kindTag(unit.kind)} at={unit.last_seen_at} stale={stale} />
        <span className="font-mono text-[13px] text-muted-foreground">{unit.label} · firmware {unit.fw_version ?? "–"} · seq {unit.last_seq} · reports every {unit.interval_s >= 60 ? `${unit.interval_s / 60} min` : `${unit.interval_s} s`}</span>
        {batch && <Link href={`/b/${batch.code}`} className="inline-flex items-center gap-1.5 font-mono text-[13px] text-signal underline underline-offset-4"><PhaseGlyph n={ph.n} />{batch.code} · {ph.label}</Link>}
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Gauge label="Core temperature" value={last?.t_core ?? null} unit="°C" sub={st?.dt_now != null ? `${st.dt_now.toFixed(1)} °C above ambient` : undefined} />
        <Gauge label="Ambient" value={last?.t_amb ?? null} unit="°C" />
        <Gauge label="Moisture" value={lastRead?.moist_pct ?? null} unit="%" band={[BAND.low, BAND.high]} />
        <Gauge label="Weight" value={lastRead?.weight_g != null ? lastRead.weight_g / 1000 : null} unit="kg" />
        <Stat label="Lid" value={lastRead?.lid === "open" ? "Open" : "Closed"} sub={lastRead?.lid === "open" ? "stirring is blocked" : "interlock satisfied"} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel title="Last 24 hours" right={<span className="font-mono text-[12px] text-muted-foreground">core vs ambient</span>}>
          <FingerprintChart points={series.map((s) => ({ ts: s.ts, core: s.t_core, amb: s.t_amb }))} label="Core temperature, last 24 hours" />
        </Panel>
        <Panel title="Controls" right={st?.stir ? <span className={cn("font-mono text-[12px]", st.stir.due ? "text-warn" : "text-muted-foreground")}>{st.stir.due ? "stir due" : "stir ok"}</span> : null}>
          {st?.stir && <p className="text-[14.5px] text-muted-foreground">{st.stir.reason}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <button disabled={!can("operator", "society_admin", "platform_admin") || !batch || busy !== null} onClick={() => act("stir", { secs: 120 }, "Stir 120 s")} className="h-11 rounded-md bg-brand px-5 text-[15px] font-medium text-brand-ink hover:bg-brand-hover disabled:opacity-45">{busy === "Stir 120 s" ? "Sending…" : "Stir now"}</button>
            <Link href="/correct" className="inline-flex h-11 items-center rounded-md border border-hairline-strong px-5 text-[15px] hover:border-ink/40">Moisture correction</Link>
          </div>
          {!can("operator", "society_admin", "platform_admin") && <p className="mt-3 text-[13.5px] text-muted-foreground"><Link href="/login" className="text-signal underline underline-offset-4">Sign in as an operator</Link> to send commands.</p>}
          {unit.kind === "simulated" && can("operator", "platform_admin") && (
            <div className="mt-5 border-t border-hairline pt-4"><p className="mb-2 flex items-center gap-2 font-mono text-[12px] text-muted-foreground">Simulated unit tools <DataTag kind="sim" /></p>
              <div className="flex flex-wrap gap-2">{[["probe_disconnect", "Unplug probe"], ["dry_spell", "Make it dry"], ["weight_glitch", "Glitch load cell"], ["offline", "Go offline"]].map(([k, l]) => <button key={k} disabled={busy !== null} onClick={() => inject(k!, l!)} className="h-9 rounded-md border border-hairline-strong px-3 text-[13.5px] hover:border-ink/40 disabled:opacity-45">{l}</button>)}</div></div>
          )}
        </Panel>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title={`Alerts${open.length ? ` · ${open.length} open` : ""}`} pad={false}>
          {anomalies.length === 0 ? <div className="p-5"><EmptyState title="No alerts">Nothing unusual has been seen on this unit.</EmptyState></div> : (
            <ul className="divide-y divide-hairline">{anomalies.map((a) => (
              <li key={a.id} className="px-4 py-3"><div className="flex items-center justify-between gap-3"><span className={cn("font-mono text-[13px] font-semibold", a.severity === "risk" ? "text-risk" : a.severity === "warn" ? "text-warn" : "text-muted-foreground")}>{a.code}{a.closed_at ? " · cleared" : ""}</span><span className="font-mono text-[12px] text-muted-foreground">{ago(a.opened_at)}</span></div><p className="mt-1 text-[14.5px] leading-6 text-muted-foreground">{a.suggested}</p></li>
            ))}</ul>)}
        </Panel>
        <Panel title="Commands" pad={false}>
          {commands.length === 0 ? <div className="p-5"><EmptyState title="No commands yet">Operators ask; the unit decides and says why when it refuses.</EmptyState></div> : (
            <ul className="divide-y divide-hairline">{commands.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3"><div><p className="text-[15px]">{c.kind === "spray" ? `Spray ${c.params.ml} ml` : `Stir ${c.params.secs} s`}</p><p className="font-mono text-[12px] text-muted-foreground">by {c.requested_by} · {ago(c.created_at)}</p></div>
                <span className={cn("rounded-sm border px-2 py-0.5 font-mono text-[12px]", c.status === "done" ? "border-good/40 text-good" : c.status === "refused" ? "border-risk/40 text-risk" : "border-hairline-strong text-muted-foreground")}>{c.status}{c.refused_reason ? `: ${c.refused_reason}` : ""}</span></li>
            ))}</ul>)}
        </Panel>
      </div>
    </>
  );
}
