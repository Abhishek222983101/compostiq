"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Check, Loader2, Play, SprayCan } from "lucide-react";
import { BAND } from "@ciq/engine";
import { Panel, DataTag, Stat, ErrorState, Skeleton, ProofChip } from "@/components/kit";
import { CornerFrame } from "@/components/ui/CornerFrame";
import { type BatchResp, kindTag } from "@/components/app/types";
import { useLive, ago, type FleetData } from "@/lib/ui/live";
import { useMe } from "@/lib/ui/session";
import { post } from "@/lib/ui/api";
import { cn } from "@/lib/utils";

const STEPS = ["Measure", "Recommend", "Approve", "Interlock check", "Spray + stir", "Re-measure"];

function MoistureBar({ v, label }: { v: number | null | undefined; label: string }) {
  return (
    <div className="w-full">
      <div className="relative h-4 rounded-full bg-surface-2"><span className="absolute inset-y-0 rounded-full bg-good-soft ring-1 ring-good/30" style={{ left: `${BAND.low}%`, width: `${BAND.high - BAND.low}%` }} />{v != null && <span className="absolute -top-1.5 h-7 w-1.5 rounded-full bg-ink transition-[left] duration-700 ease-out" style={{ left: `${Math.min(99, Math.max(0, v))}%` }} />}</div>
      <p className="mt-2 flex justify-between font-mono text-[13px] text-muted-foreground"><span>{label}</span><span className="text-ink">{v != null ? `${v.toFixed(1)} %` : "–"}</span></p>
    </div>
  );
}

export function CorrectClient() {
  const sp = useSearchParams();
  const { data: fleet } = useLive<FleetData>("/api/data/fleet", 20000);
  const open = (fleet?.units ?? []).filter((u) => u.batch);
  const [code, setCode] = useState(sp.get("batch") ?? "PWI-B-0007");
  const { data, error, loading, refresh } = useLive<BatchResp>(`/api/data/batch/${code}`, 6000);
  const { can, inSociety, me } = useMe();
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (error && !data) return <ErrorState what="that batch" onRetry={() => refresh()} />;
  if (loading || !data) return <Skeleton className="h-[420px]" />;
  const { batch: b, state: s, corrections } = data;
  const pend = corrections.find((c) => c.outcome === "pending");
  const last = corrections.find((c) => c.outcome !== "pending");
  const rec = s.recommendation;
  const allowed = can("operator", "society_admin", "platform_admin") && inSociety(b.society);
  const settleLeft = pend ? Math.max(0, 600 - Math.round((now - new Date(pend.created_at).getTime()) / 1000)) : 0;
  const step = pend ? (settleLeft > 0 ? 5 : 6) : rec && rec.kind !== "none" ? 2 : 1;
  const approve = async () => {
    if (!rec || rec.kind === "none") return;
    setBusy(true);
    const r = await post<{ kind: string; amount: number }>("/api/corrections", { batch: b.code });
    if (r.ok) {
      if (r.data.kind === "dry" && b.sim) await post(`/api/units/${b.unit}/inject`, { what: "add_dry", kg: r.data.amount }, { quiet: true });
      toast.success(r.data.kind === "water" ? `Approved ${r.data.amount} L. The unit checks its limits, sprays, stirs, then waits ten minutes.` : `Logged ${r.data.amount} kg of dry leaves. Stir, then re-check in ten minutes.`);
      refresh();
    }
    setBusy(false);
  };
  const recheck = async () => {
    if (!pend) return;
    setBusy(true);
    const r = await post<{ outcome: string; message?: string }>(`/api/corrections/${pend.id}/recheck`, undefined, { quiet: true });
    if (r.status === 202) toast.message(r.data.message ?? "Still settling."); else if (r.ok) toast.success(`Re-check done: ${r.data.outcome}.`); else toast.error(r.data.error ?? "Re-check failed.");
    refresh(); setBusy(false);
  };
  const mm = String(Math.floor(settleLeft / 60)).padStart(2, "0"), ss = String(settleLeft % 60).padStart(2, "0");
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="pick" className="font-mono text-[13px] text-muted-foreground">Batch</label>
        <select id="pick" value={code} onChange={(e) => setCode(e.target.value)} className="h-11 rounded-md border border-hairline-strong bg-surface px-3 font-mono text-[14px]">
          {open.map((u) => <option key={u.batch} value={u.batch!}>{u.batch} · {u.moisture != null ? `${u.moisture.toFixed(0)} %` : "–"}{u.moisture != null && (u.moisture < BAND.low || u.moisture > BAND.high) ? " · out of band" : ""}</option>)}
        </select>
        <DataTag kind={kindTag(b.unit_kind)} />
        <span className="font-mono text-[12.5px] text-muted-foreground">{b.sim ? "A simulated unit: safe to try. " : ""}{!allowed && <Link href="/login" className="text-signal underline underline-offset-4">Sign in as the operator</Link>}{!allowed && " to approve."}</span>
      </div>

      <CornerFrame label="how a correction works" className="mt-5 border border-hairline">
        <div className="relative p-4 md:p-7">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className={cn("rounded-lg border bg-surface p-5", step <= 2 ? "border-brand/50 shadow-[0_0_0_3px_var(--brand-soft)]" : "border-hairline-strong")}><p className="font-mono text-[13px] text-muted-foreground">the unit · {b.unit}</p><div className="my-5"><MoistureBar v={s.moisture_pct} label="moisture now" /></div><dl className="grid grid-cols-3 gap-2 font-mono text-[12.5px]"><div><dt className="text-muted-foreground">mass</dt><dd className="text-[16px]">{s.mass_kg?.toFixed(1) ?? "–"} kg</dd></div><div><dt className="text-muted-foreground">core</dt><dd className="text-[16px]">{s.core_c?.toFixed(0) ?? "–"} °C</dd></div><div><dt className="text-muted-foreground">phase</dt><dd className="text-[16px]">{s.phase ?? "–"}</dd></div></dl></div>
            <div className={cn("rounded-lg border bg-surface p-5", step >= 2 && step <= 5 ? "border-brand/50 shadow-[0_0_0_3px_var(--brand-soft)]" : "border-hairline-strong")}><p className="font-mono text-[13px] text-muted-foreground">operator phone</p>
              <div className="mx-auto mt-3 w-full max-w-[250px] rounded-2xl border-2 border-ink/80 bg-surface p-3"><div className="mx-auto mb-2 h-1 w-10 rounded-full bg-ink/20" />
                {pend ? <div className="py-3 text-center"><Loader2 className="mx-auto size-6 animate-spin text-brand" aria-hidden /><p className="mt-2 text-[15px]">{pend.kind === "water" ? `${pend.recommendation.amount} L approved` : "Dry leaves logged"}</p><p className="font-mono text-[12px] text-muted-foreground">{settleLeft > 0 ? `re-check in ${mm}:${ss}` : "settled: ready to re-check"}</p></div>
                : rec && rec.kind !== "none" ? <div className="text-center"><p className="font-mono text-[11.5px] text-muted-foreground">{rec.formula.text}</p><p className="font-display my-1 text-[44px] leading-none">{rec.amount} {rec.unit}</p><p className="text-[13px] leading-5 text-muted-foreground">{rec.kind === "water" ? "of water" : "of dry leaves"}{rec.capped ? " (capped, repeat after re-check)" : ""}</p><button onClick={approve} disabled={!allowed || busy} className="mt-3 h-12 w-full rounded-md bg-brand text-[15px] font-medium text-brand-ink hover:bg-brand-hover disabled:opacity-45">{busy ? "Sending…" : "Approve"}</button></div>
                : <div className="py-6 text-center"><Check className="mx-auto size-6 text-good" aria-hidden /><p className="mt-2 text-[15px]">{rec?.reason ?? "Nothing to do"}</p></div>}
              </div>
              {rec && rec.kind !== "none" && !pend && <p className="mt-3 text-[13.5px] leading-5 text-muted-foreground">{rec.reason}</p>}</div>
            <div className={cn("rounded-lg border bg-surface p-5", step === 6 ? "border-brand/50 shadow-[0_0_0_3px_var(--brand-soft)]" : "border-hairline-strong")}><p className="font-mono text-[13px] text-muted-foreground">re-check · before and after</p>
              <div className="my-5 space-y-4"><MoistureBar v={pend?.before.moisture_pct ?? last?.before.moisture_pct} label="before" /><MoistureBar v={last?.after?.moisture_pct ?? (pend ? null : s.moisture_pct)} label={last ? `after · ${last.outcome}` : "after"} /></div>
              {pend && <button onClick={recheck} disabled={busy} className="h-11 w-full rounded-md border border-hairline-strong text-[14.5px] hover:border-ink/40 disabled:opacity-45">{settleLeft > 0 ? "Re-check early (forces a reading)" : "Re-check now"}</button>}
              {!pend && last && <p className="text-[13.5px] text-muted-foreground">{ago(last.measured_at ?? last.created_at)}. Saved in the passport.</p>}</div>
          </div>
          <ol className="mt-6 grid gap-2 sm:grid-cols-3 lg:grid-cols-6" aria-label="Steps">{STEPS.map((t, i) => <li key={t} className={cn("relative overflow-hidden rounded-md border px-3 py-2.5 text-[14px]", i + 1 < step ? "border-good/40 bg-good-soft" : i + 1 === step ? "border-ink bg-ink text-bg" : "border-hairline-strong text-muted-foreground")}><span className="font-mono text-[11.5px] opacity-70">{i + 1}</span> {t}</li>)}</ol>
        </div>
      </CornerFrame>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Last correction" value={last ? `${last.before.moisture_pct}→${last.after?.moisture_pct ?? "…"} %` : "–"} sub={last ? last.outcome : "none yet on this batch"} />
        <Stat label="Formula" value="W = f(M, m, t)" sub="water to add = M(t−m)/(1−t); dry matter has its own" />
        <Stat label="Safety caps" value="1.5 L · 3 L" sub="per cycle · per day, checked twice" />
        <Stat label="Re-check" value="10 min" sub="after the water has settled" />
      </div>

      <h2 className="font-display mt-14 text-[40px] leading-none">Three ways in.</h2>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {[
          { k: "A", t: "Watch it", d: "The last corrections on real data, with before, after and outcome.", tag: <DataTag kind="sim" />, a: <Link className="text-signal underline underline-offset-4" href={`/b/${b.code}`}>Open the batch log</Link> },
          { k: "B", t: "Try it on the simulator", d: "Pick a simulated unit above, press Make it dry on its page, then approve here.", tag: <DataTag kind="sim" />, a: <Link className="text-signal underline underline-offset-4" href={`/units/${b.unit}`}>Open {b.unit}</Link> },
          { k: "C", t: "Run it for real", d: "On the real unit the same Approve sends a signed command; the firmware checks the lid, tank and caps first.", tag: <DataTag kind="future" />, a: <span className="text-muted-foreground">{me ? "Needs the hardware on the table." : "Sign in first."}</span> },
        ].map((c) => <div key={c.k} className="flex flex-col rounded-xl border border-hairline bg-surface p-5"><div className="flex items-center justify-between"><span className="font-mono text-[12.5px] text-muted-foreground">{c.k}</span>{c.tag}</div><h3 className="font-display mt-3 text-[30px] leading-none">{c.t}</h3><p className="mt-3 text-[15.5px] leading-6 text-muted-foreground">{c.d}</p><p className="mt-auto pt-4 text-[14.5px]">{c.a}</p></div>)}
      </div>
      <Panel className="mt-8" title="Step-by-step log" pad={false}>
        {corrections.length === 0 ? <p className="p-5 text-[15px] text-muted-foreground">No corrections on this batch yet. Pick one that is out of band, or press Make it dry on a simulated unit.</p> : <ul className="divide-y divide-hairline">{corrections.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"><span className="inline-flex items-center gap-2 text-[15px]">{c.kind === "water" ? <SprayCan className="size-4 text-estimate" aria-hidden /> : <Play className="size-4" aria-hidden />}{c.kind === "water" ? `${c.recommendation.amount} L water` : `${c.recommendation.amount} kg dry leaves`}<span className="font-mono text-[12.5px] text-muted-foreground">{c.before.moisture_pct} % → {c.after?.moisture_pct ?? "…"} %</span></span><span className="font-mono text-[12.5px] text-muted-foreground">{c.outcome} · {ago(c.created_at)}</span></li>)}</ul>}
      </Panel>
      <p className="mt-4 flex flex-wrap gap-2"><ProofChip href="/drill" label="Safety drill" /><ProofChip href={`/p/${b.code}`} label="Passport records this" /></p>
    </>
  );
}
