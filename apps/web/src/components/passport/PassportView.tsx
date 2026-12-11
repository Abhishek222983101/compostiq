"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { Check, ShieldAlert, Printer, Hammer, Undo2 } from "lucide-react";
import { verifyChain, type StoredEvent, type VerifyResult, GENESIS } from "@ciq/engine";
import { FingerprintChart } from "@/components/app/FingerprintChart";
import { DataTag, ErrorState, Hash, Skeleton, ProofChip } from "@/components/kit";
import { useLive, ago } from "@/lib/ui/live";
import { cn } from "@/lib/utils";

type Passport = {
  batch: { code: string; society: string; unit: string; stage: string; grade: string | null; source: string | null; start_mass_g: number | null; final_mass_g: number | null; opened_at: string; harvested_at: string | null; head_seq: number; head_hash: string; sim: boolean };
  chain: StoredEvent[]; fingerprint: [number, number | null, number | null][];
  corrections: { kind: string; before: { moisture_pct: number }; after: { moisture_pct?: number } | null; outcome: string }[];
  inspection: { result: string; gi: number | null } | null; grade: { grade: string | null; evidence: string[]; note: string } | null; bags: { code: string; qty_g: number; status: string }[];
};
const fmtD = (s: string | null) => (s ? new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "–");

export function useVerifier(chain: StoredEvent[] | undefined) {
  const [res, setRes] = useState<VerifyResult | null>(null);
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const run = useCallback(async (override?: StoredEvent[]) => {
    const ev = override ?? chain; if (!ev) return;
    setRunning(true); setRes(null); setStep(0);
    const r = await verifyChain(ev);
    const stop = r.ok ? ev.length : r.brokenAt;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const total = reduce ? 0 : Math.min(1200, stop * 18);
    const t0 = performance.now();
    await new Promise<void>((done) => { const tick = (now: number) => { const k = total === 0 ? 1 : Math.min(1, (now - t0) / total); setStep(Math.round(stop * k)); if (k < 1) requestAnimationFrame(tick); else done(); }; requestAnimationFrame(tick); });
    setRes(r); setRunning(false);
  }, [chain]);
  return { res, step, running, run, reset: () => { setRes(null); setStep(0); } };
}

export function Seal({ ok, n, at }: { ok: boolean; n: number; at?: number }) {
  return ok ? (
    <div className="stamp-in grid size-36 -rotate-6 place-items-center rounded-full border-[3px] border-stamp/85 text-center font-mono font-semibold leading-tight text-stamp"><span className="text-[13px]">CHAIN INTACT<br /><span className="text-[22px]">{n}</span><br /><span className="text-[11px] font-normal">events verified</span></span></div>
  ) : (
    <div className="shake-x grid size-36 place-items-center rounded-full border-[3px] border-dashed border-risk text-center font-mono font-semibold leading-tight text-risk"><span className="text-[13px]">CHAIN BROKEN<br /><span className="text-[22px]">#{at}</span><br /><span className="text-[11px] font-normal">exact event</span></span></div>
  );
}

export function PassportView({ code }: { code: string }) {
  const { data, error, loading, refresh } = useLive<Passport>(`/api/p/${code}`, 60000);
  const [events, setEvents] = useState<StoredEvent[] | null>(null);
  const [tampered, setTampered] = useState<number | null>(null);
  const [qr, setQr] = useState("");
  const chain = events ?? data?.chain;
  const v = useVerifier(chain);
  useEffect(() => { if (data && !events) setEvents(data.chain); }, [data, events]);
  useEffect(() => { QRCode.toString(`${window.location.origin}/p/${code}`, { type: "svg", margin: 1, errorCorrectionLevel: "M" }).then(setQr).catch(() => setQr("")); }, [code]);
  const autoRan = useRef(false);
  useEffect(() => { if (chain && !autoRan.current && new URLSearchParams(window.location.search).has("verify")) { autoRan.current = true; v.run(); } }, [chain, v]);
  const tamper = useCallback(() => {
    if (!data) return;
    const ev = structuredClone(data.chain); const cand = ev.filter((e) => e.type === "inspection" || e.type === "harvest" || e.type === "intake");
    const pick = cand.length ? cand[Math.floor(cand.length / 2)]! : ev[Math.floor(ev.length / 2)]!;
    pick.payload = { ...pick.payload, edited: true }; // changes one event only, in this browser; nothing is written anywhere
    setEvents(ev); setTampered(pick.seq); v.run(ev);
  }, [data, v]);
  const restore = () => { if (!data) return; setEvents(data.chain); setTampered(null); v.run(data.chain); };
  const keyEvents = useMemo(() => (chain ?? []).filter((e) => !["readings_hour", "estimate", "intake", "stir_done", "spray_done"].includes(e.type)).slice(0, 14), [chain]);
  if (error && !data) return <ErrorState what={`passport ${code}`} onRetry={() => refresh()} />;
  if (loading || !data) return <Skeleton className="h-[520px]" />;
  const b = data.batch;
  const counts = (chain ?? []).reduce<Record<string, number>>((a, e) => ((a[e.type] = (a[e.type] ?? 0) + 1), a), {});
  return (
    <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
      <article className="relative rounded-sm border border-[#d9ccb2] bg-kraft p-6 shadow-[0_1px_0_rgb(0_0_0/0.04)] md:p-9" aria-label={`Passport for batch ${b.code}`}>
        <div className="flex items-start justify-between gap-4"><div><p className="font-mono text-[12px] tracking-[0.08em] text-ink/60">COMPOSTIQ · BATCH PASSPORT</p><h2 className="font-display mt-2 text-[52px] leading-none md:text-[64px]">{b.code}</h2><p className="mt-2 font-mono text-[13px] text-ink/70">{b.society} · unit {b.unit} · {b.source ?? "–"}</p></div><div className="flex flex-col items-end gap-2">{b.sim && <DataTag kind="sim" />}{b.grade && <span className="rounded-sm border border-ink/40 px-2.5 py-1 font-mono text-[15px] font-semibold">GRADE {b.grade}</span>}</div></div>
        <div className="mt-6 rounded-sm bg-white/45 p-3"><FingerprintChart points={data.fingerprint.map(([ts, core, amb]) => ({ ts, core, amb }))} label="Temperature fingerprint of this batch" /></div>
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-ink/20 pt-5 md:grid-cols-4">
          {[["Opened", fmtD(b.opened_at)], ["Harvested", fmtD(b.harvested_at)], ["Start mass", b.start_mass_g ? `${(b.start_mass_g / 1000).toFixed(1)} kg` : "–"], ["Finished", b.final_mass_g ? `${(b.final_mass_g / 1000).toFixed(1)} kg` : "–"]].map(([k, val]) => <div key={k}><dt className="font-mono text-[11.5px] text-ink/60">{k}</dt><dd className="font-mono text-[18px]">{val}</dd></div>)}
        </dl>
        {data.grade && <div className="mt-5 rounded-sm border border-ink/20 bg-white/40 p-4"><p className="font-mono text-[12px] text-ink/60">Quality, from evidence</p><ul className="mt-2 space-y-1 text-[14.5px]">{data.grade.evidence.map((x) => <li key={x}>· {x}</li>)}</ul><p className="mt-2 text-[13.5px] text-ink/70">{data.grade.note}</p></div>}
        {data.corrections.length > 0 && <p className="mt-4 text-[14.5px]">{data.corrections.length} moisture corrections, {data.corrections.filter((c) => c.outcome === "improved").length} improved on re-check.</p>}
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-ink/20 pt-5"><div><p className="font-mono text-[11.5px] text-ink/60">Head hash · #{b.head_seq}</p><Hash value={b.head_hash} a={10} b={8} /></div>{qr && <div className="size-24 bg-white p-1" dangerouslySetInnerHTML={{ __html: qr.replace("<svg", '<svg width="100%" height="100%"') }} aria-label="QR code that opens this passport" role="img" />}</div>
      </article>

      <div className="grid content-start gap-5">
        <section className="rounded-lg border border-hairline bg-surface p-5">
          <p className="font-mono text-[12.5px] text-muted-foreground">Check it yourself</p>
          <h3 className="font-display mt-1 text-[32px] leading-none">Verify this batch</h3>
          <p className="mt-2 text-[15px] leading-6 text-muted-foreground">Your browser recomputes every hash from the first event. No server is asked to vouch for it.</p>
          <div className="mt-4 flex flex-wrap items-center gap-3"><button onClick={() => v.run()} disabled={v.running} className="inline-flex h-11 items-center gap-2 rounded-md bg-brand px-5 text-[15px] font-medium text-brand-ink hover:bg-brand-hover disabled:opacity-60"><Check className="size-4" aria-hidden />{v.running ? "Verifying…" : "Verify"}</button>
            {tampered === null ? <button onClick={tamper} className="inline-flex h-11 items-center gap-2 rounded-md border border-hairline-strong px-4 text-[14.5px] hover:border-ink/40"><Hammer className="size-4" aria-hidden />Break the chain (this tab only)</button> : <button onClick={restore} className="inline-flex h-11 items-center gap-2 rounded-md border border-hairline-strong px-4 text-[14.5px] hover:border-ink/40"><Undo2 className="size-4" aria-hidden />Restore</button>}</div>
          <div className="mt-5 min-h-[170px]" aria-live="polite">
            {(v.running || v.res) && <div className="flex items-center gap-5"><div className="min-w-0 flex-1"><p className="font-mono text-[13px] tabular-nums">{v.step} / {chain?.length} events</p><div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2"><div className={cn("h-full rounded-full", v.res && !v.res.ok ? "bg-risk" : "bg-brand")} style={{ width: `${((v.step) / (chain?.length || 1)) * 100}%` }} /></div>
              <ul className="mt-3 space-y-0.5 font-mono text-[12px] text-muted-foreground">{(chain ?? []).slice(Math.max(0, v.step - 4), v.step).map((e) => <li key={e.seq} className="flex gap-2"><span className="text-good">✓</span>#{e.seq} {e.type} <span className="truncate">{e.hash.slice(0, 8)}…</span></li>)}</ul></div>
              {v.res && <Seal ok={v.res.ok} n={v.res.ok ? v.res.count : 0} at={v.res.ok ? undefined : v.res.brokenAt} />}</div>}
            {v.res && !v.res.ok && <div className="mt-3 flex items-start gap-2 rounded-md border border-risk/40 bg-risk-soft p-3 text-[14.5px]"><ShieldAlert className="mt-0.5 size-4 shrink-0 text-risk" aria-hidden /><span>The chain breaks at event <b>#{v.res.brokenAt}</b> ({v.res.reason.replaceAll("_", " ")}). {tampered ? "That is the one event this tab edited. Nothing was saved." : "This passport has been altered."}</span></div>}
            {!v.running && !v.res && <p className="text-[14px] text-muted-foreground">Press Verify. Then break the chain and verify again to see exactly where it breaks.</p>}
          </div>
        </section>
        <section className="rounded-lg border border-hairline bg-surface p-5"><p className="font-mono text-[12.5px] text-muted-foreground">The story, as events</p>
          <ol className="mt-3 space-y-2">{keyEvents.map((e) => <li key={e.seq} className="flex items-baseline justify-between gap-3 text-[14.5px]"><span><span className="font-mono text-[12px] text-muted-foreground">#{e.seq}</span> {e.type.replaceAll("_", " ")}</span><span className="font-mono text-[12px] text-muted-foreground">{ago(e.ts)}</span></li>)}</ol>
          <p className="mt-3 border-t border-hairline pt-3 font-mono text-[12px] text-muted-foreground">{b.head_seq} events: {Object.entries(counts).sort((a, b2) => b2[1] - a[1]).slice(0, 4).map(([k, n]) => `${n}× ${k}`).join(" · ")}. First link starts from {GENESIS.slice(0, 6)}…</p></section>
        <div className="flex flex-wrap gap-2"><ProofChip href={`/api/p/${b.code}`} label="Passport JSON" /><ProofChip href={`/b/${b.code}`} label="Batch page" /><Link href={`/p/${b.code}/label`} className="inline-flex min-h-6 items-center gap-1.5 rounded-sm border border-hairline-strong bg-surface px-2 font-mono text-[11.5px] leading-5 text-stamp hover:border-stamp"><Printer className="size-3" aria-hidden />Print bag label</Link></div>
      </div>
    </div>
  );
}
