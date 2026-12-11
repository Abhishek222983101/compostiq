"use client";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { DataTag, EmptyState, ErrorState, Skeleton, ProofChip } from "@/components/kit";
import { useLive } from "@/lib/ui/live";
import { useMe } from "@/lib/ui/session";
import { post } from "@/lib/ui/api";
import { cn } from "@/lib/utils";

type L = { id: string; society: string; society_name: string; batch: string; grade: "A" | "B"; qty_g: number; qty_left_g: number; status: string; harvested_at: string | null; sim: boolean; gi: number | null; band: { low: number; high: number; label: string; verified: boolean; note: string } | null; suggestions: { buyer: { id: string; name: string; kind: string }; score: number; km: number; reasons: string[] }[] };

export function MarketClient() {
  const { data, error, loading, refresh } = useLive<{ listings: L[] }>("/api/data/market", 20000);
  const { me, can, inSociety } = useMe();
  const [grade, setGrade] = useState("all");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState<string | null>(null);
  if (error && !data) return <ErrorState what="the market" onRetry={() => refresh()} />;
  if (loading || !data) return <Skeleton className="h-72" />;
  const rows = data.listings.filter((l) => grade === "all" || l.grade === grade);
  async function order(l: L) { setBusy(l.id); const g = Math.round((qty[l.id] ?? 0.5) * 1000); const r = await post(`/api/orders`, { kind: "sale", listing: l.id, qty_g: g }); if (r.ok) { toast.success(`Order placed for ${(g / 1000).toFixed(1)} kg. It is now an event in the batch's passport.`); refresh(); } setBusy(null); }
  return (
    <>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Grade">{["all", "A", "B"].map((g) => <button key={g} onClick={() => setGrade(g)} aria-pressed={grade === g} className={cn("h-11 rounded-full border px-5 text-[15px]", grade === g ? "border-ink bg-ink text-bg" : "border-hairline-strong bg-surface hover:border-ink/40")}>{g === "all" ? "All grades" : `Grade ${g}`}</button>)}<span className="ml-auto font-mono text-[12.5px] text-muted-foreground">Buyers and societies here are fictional demo data.</span></div>
      {rows.length === 0 ? <div className="mt-6"><EmptyState title="Nothing listed">Finished, inspected batches show up here once a society lists them.</EmptyState></div> : (
        <ul className="mt-6 grid gap-4 lg:grid-cols-2">{rows.map((l) => (
          <li key={l.id} className="flex flex-col rounded-xl border border-hairline bg-surface p-5 md:p-6">
            <div className="flex items-start justify-between gap-3"><div><p className="font-mono text-[13px] text-muted-foreground">{l.society_name}</p><h3 className="font-display text-[34px] leading-none">{l.batch}</h3></div><div className="flex flex-col items-end gap-1.5"><span className="rounded-sm border border-good/40 bg-good-soft px-2.5 py-1 font-mono text-[14px] font-semibold text-good">Grade {l.grade}</span>{l.sim && <DataTag kind="sim" />}</div></div>
            <p className="mt-3 text-[15px] text-muted-foreground">Based on: inspection passed{l.gi != null ? `, germination index ${Number(l.gi).toFixed(0)} %` : ""}. Not lab-certified.</p>
            <dl className="mt-4 grid grid-cols-3 gap-3"><div><dt className="font-mono text-[12px] text-muted-foreground">Available</dt><dd className="font-mono text-[22px]">{(l.qty_left_g / 1000).toFixed(1)} kg</dd></div><div className="col-span-2"><dt className="font-mono text-[12px] text-muted-foreground">{l.band?.label ?? "Price"}</dt><dd className="font-mono text-[22px]">{l.band ? `₹${l.band.low} to ₹${l.band.high} / kg` : "–"}</dd>{l.band && !l.band.verified && <dd className="font-mono text-[11.5px] text-warn">placeholder band, not a quote</dd>}</div></dl>
            <p className="mt-4 flex flex-wrap gap-2"><ProofChip href={`/p/${l.batch}`} label="Passport" /><Link href={`/p/${l.batch}?verify=1`} className="inline-flex min-h-6 items-center rounded-sm border border-hairline-strong bg-surface px-2 font-mono text-[11.5px] leading-5 text-stamp hover:border-stamp">Verify now</Link></p>
            {can("society_admin", "platform_admin") && inSociety(l.society) && l.suggestions.length > 0 && (<div className="mt-4 rounded-lg border border-hairline bg-surface-2/50 p-4"><p className="font-mono text-[12.5px] text-muted-foreground">Suggested buyers, and why</p><ul className="mt-2 space-y-2">{l.suggestions.map((s) => <li key={s.buyer.id} className="text-[14.5px]"><b>{s.buyer.name}</b> <span className="font-mono text-[12px] text-muted-foreground">· score {s.score} · {s.km} km</span><br /><span className="text-muted-foreground">{s.reasons.slice(0, 3).join(" · ")}</span></li>)}</ul></div>)}
            <div className="mt-auto pt-5">{can("buyer") && l.qty_left_g > 0 ? <div className="flex flex-wrap items-center gap-3"><label htmlFor={`q${l.id}`} className="font-mono text-[13px] text-muted-foreground">kg</label><input id={`q${l.id}`} type="number" min={0.1} max={l.qty_left_g / 1000} step={0.1} value={qty[l.id] ?? 0.5} onChange={(e) => setQty({ ...qty, [l.id]: Number(e.target.value) })} className="h-11 w-24 rounded-md border border-hairline-strong bg-surface px-3 text-[15px]" /><button disabled={busy === l.id} onClick={() => order(l)} className="h-11 rounded-md bg-brand px-5 text-[15px] font-medium text-brand-ink hover:bg-brand-hover disabled:opacity-50">{busy === l.id ? "Ordering…" : "Order"}</button></div> : l.qty_left_g === 0 ? <p className="font-mono text-[13px] text-muted-foreground">Sold out</p> : <p className="text-[14px] text-muted-foreground">{me ? "Sign in as a buyer to order." : <><Link href="/login" className="text-signal underline underline-offset-4">Sign in as a buyer</Link> to order.</>}</p>}</div>
          </li>))}</ul>)}
    </>
  );
}
