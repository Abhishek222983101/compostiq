"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { germinationIndex, gradeBatch, BAND } from "@ciq/engine";
import { Panel, DataTag, ErrorState, Skeleton, ProofChip, Hash, EmptyState } from "@/components/kit";
import { FingerprintChart } from "@/components/app/FingerprintChart";
import { PhaseGauge } from "@/components/app/PhaseGauge";
import { EstimateCard } from "@/components/app/EstimateCard";
import { type BatchResp, kindTag, stageLabel } from "@/components/app/types";
import { PHASES, phaseByKey } from "@/lib/phases";
import { useLive, ago } from "@/lib/ui/live";
import { useMe } from "@/lib/ui/session";
import { post } from "@/lib/ui/api";
import { cn } from "@/lib/utils";

const STAGES = ["active", "curing", "ready", "harvested", "packaged"] as const;
const sel = "h-11 w-full rounded-md border border-hairline-strong bg-surface px-3 text-[15px] focus-visible:outline-2 focus-visible:outline-brand";

export function BatchClient({ code }: { code: string }) {
  const { data, error, loading, refresh } = useLive<BatchResp>(`/api/data/batch/${code}`, 15000);
  const { can, inSociety } = useMe();
  const [busy, setBusy] = useState<string | null>(null);
  const markers = useMemo(() => (data?.events ?? []).filter((e) => ["stir_done", "spray_done", "correction", "stage_changed", "harvest", "fault"].includes(e.type)).map((e) => ({ ts: new Date(e.ts).getTime(), type: e.type })), [data]);
  if (error && !data) return <ErrorState what={`batch ${code}`} onRetry={() => refresh()} />;
  if (loading || !data) return <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-96" /><Skeleton className="h-96" /></div>;
  const { batch: b, state: s, hourly, events, corrections, inspections, bags, listing } = data;
  const ph = phaseByKey(s.phase ?? b.phase);
  const idx = STAGES.indexOf(b.stage as (typeof STAGES)[number]);
  const writer = can("operator", "society_admin", "platform_admin") && inSociety(b.society);
  const admin = can("society_admin", "platform_admin") && inSociety(b.society);
  const lastInsp = inspections[0];
  const run = async (label: string, url: string, body?: unknown, ok?: string) => { setBusy(label); const r = await post(url, body); if (r.ok) { toast.success(ok ?? `${label} done.`); await refresh(); } setBusy(null); return r; };
  const gradeNow = lastInsp ? gradeBatch({ inspection_passed: lastInsp.result === "pass", gi: lastInsp.gi, lab: null }) : null;
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <DataTag kind={kindTag(b.unit_kind)} />
        <span className="font-mono text-[13px] text-muted-foreground">{b.society} · unit <Link className="text-signal underline underline-offset-4" href={`/units/${b.unit}`}>{b.unit}</Link> · {b.source ?? "–"} · opened {new Date(b.opened_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}</span>
        {b.grade && <span className="rounded-sm border border-good/40 bg-good-soft px-2 py-0.5 font-mono text-[12.5px] text-good">Grade {b.grade}</span>}
        <span className="ml-auto flex flex-wrap gap-2"><ProofChip href={`/p/${b.code}`} label="Passport" /><ProofChip href={`/api/p/${b.code}`} label="Passport JSON" /></span>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <Panel title="Phase now" right={<DataTag at={s.computed_at} />}><PhaseGauge phase={s.phase ?? b.phase} core={s.core_c} dt={s.dt_now} day={s.age_h ?? null} /></Panel>
        <Panel title="The phase ladder" right={<span className="font-mono text-[12px] text-muted-foreground">what the unit does in each</span>}>
          <ol className="grid gap-3 sm:grid-cols-2">{PHASES.map((p) => (
            <li key={p.key} className={cn("relative rounded-lg border p-3.5", p.n === ph.n ? "border-2 bg-surface" : "border-hairline bg-surface-2/40")} style={p.n === ph.n ? { borderColor: p.color } : undefined}>
              {p.n === ph.n && <span className="absolute right-2 top-2 rounded-[3px] bg-ink px-1.5 font-mono text-[11px] text-white">now</span>}
              <p className="font-display text-[28px] leading-none" style={{ color: p.color }}>{p.label}</p>
              <p className="mt-2 text-[14px] leading-5 text-muted-foreground">{p.does}</p></li>))}</ol>
          <p className="mt-4 font-mono text-[12.5px] text-muted-foreground">Phase changes need 3 hours of agreement. Peak core so far {s.peak_core != null ? `${s.peak_core.toFixed(1)} °C` : "–"}; longest run at 55 °C or above {s.longest_ge55_h ?? 0} h.</p>
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel title="The fingerprint" right={<span className="font-mono text-[12px] text-muted-foreground">measured solid · estimate dashed</span>}>
          <FingerprintChart points={hourly.map((h) => ({ ts: h.ts + 1800_000, core: h.core, amb: h.amb }))} markers={markers} estimate={["active", "curing"].includes(b.stage) ? s.estimate : null} />
        </Panel>
        <EstimateCard est={s.estimate} />
      </div>

      {["active", "curing"].includes(b.stage) && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Panel title="Moisture" right={s.moisture_pct != null ? <span className={cn("font-mono text-[13px]", s.moisture_pct >= BAND.low && s.moisture_pct <= BAND.high ? "text-good" : "text-warn")}>{s.moisture_pct.toFixed(1)} %</span> : null}>
            {s.recommendation ? (<>
              <p className="text-[16px] leading-7">{s.recommendation.reason}</p>
              {s.recommendation.kind !== "none" && (
                <div className="mt-4 rounded-lg border border-hairline bg-surface-2/50 p-4"><p className="font-mono text-[12.5px] text-muted-foreground">{s.recommendation.formula.name}</p><p className="font-mono text-[15px]">{s.recommendation.formula.text}</p><p className="mt-1 font-mono text-[12.5px] text-muted-foreground">{Object.entries(s.recommendation.formula.inputs).map(([k, v]) => `${k} = ${v}`).join(" · ")} → {s.recommendation.formula.result} {s.recommendation.unit}</p></div>)}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link href={`/correct?batch=${b.code}`} className="inline-flex h-11 items-center rounded-md bg-brand px-5 text-[15px] font-medium text-brand-ink hover:bg-brand-hover">{s.recommendation.kind === "none" ? "Open corrections" : `Review and approve ${s.recommendation.amount} ${s.recommendation.unit}`}</Link>
                <span className="font-mono text-[12.5px] text-muted-foreground">re-checked after {s.recommendation.wait_minutes || 10} min</span></div></>) : <p className="text-muted-foreground">Waiting for a moisture and weight reading.</p>}
          </Panel>
          <Panel title="Stirring">
            <p className="text-[16px] leading-7">{s.stir?.reason ?? "–"}</p>
            <p className={cn("mt-3 font-mono text-[13px]", s.stir?.due ? "text-warn" : "text-muted-foreground")}>{s.stir?.due ? "Stir due" : "On schedule"}{s.stir?.urgent ? " · urgent" : ""}</p>
            <Link href={`/units/${b.unit}`} className="mt-4 inline-flex h-11 items-center rounded-md border border-hairline-strong px-5 text-[15px] hover:border-ink/40">Open the unit to stir</Link>
          </Panel>
        </div>)}

      <Panel className="mt-6" title="Stage" right={<span className="font-mono text-[12px] text-muted-foreground">each move is an event in the passport</span>}>
        <ol className="flex flex-wrap gap-2" aria-label="Stages">{STAGES.map((st, i) => <li key={st} className={cn("rounded-full border px-4 py-2 text-[14.5px]", i < idx ? "border-good/40 bg-good-soft text-good" : i === idx ? "border-ink bg-ink text-bg" : "border-hairline-strong text-muted-foreground")}>{i < idx ? "✓ " : ""}{stageLabel[st]}</li>)}</ol>
        {writer ? (
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {b.stage === "active" && <button disabled={busy !== null} onClick={() => run("Move to curing", `/api/batches/${b.code}/stage`, { to: "curing" })} className="h-11 rounded-md bg-brand px-5 text-[15px] font-medium text-brand-ink hover:bg-brand-hover disabled:opacity-45">Move to curing</button>}
            {b.stage === "curing" && <button disabled={busy !== null} onClick={() => run("Move to Ready", `/api/batches/${b.code}/stage`, { to: "ready" })} className="h-11 rounded-md bg-brand px-5 text-[15px] font-medium text-brand-ink hover:bg-brand-hover disabled:opacity-45">Mark Ready for harvest</button>}
            {b.stage === "ready" && <button disabled={busy !== null} onClick={() => run("Harvest", `/api/batches/${b.code}/harvest`, undefined, "Harvested. Weighed from the load cell.")} className="h-11 rounded-md bg-brand px-5 text-[15px] font-medium text-brand-ink hover:bg-brand-hover disabled:opacity-45">Harvest and weigh</button>}
            {b.stage === "harvested" && <PackageForm onGo={(n) => run("Package", `/api/batches/${b.code}/package`, { bags: n }, "Packaged. Each bag has a code and a QR.")} busy={busy !== null} />}
            {b.stage === "packaged" && admin && grade_ok(lastInsp) && !listing && <button disabled={busy !== null} onClick={() => run("List", "/api/listings", { batch: b.code, bags: bags.filter((x) => x.status === "stock").slice(0, 2).map((x) => x.code) }, "Listed on the market with an indicative price.")} className="h-11 rounded-md bg-brand px-5 text-[15px] font-medium text-brand-ink hover:bg-brand-hover disabled:opacity-45">List two bags on the market</button>}
            {b.stage === "curing" && !lastInsp && <span className="text-[14px] text-muted-foreground">Ready needs a passed inspection. Fill the form below.</span>}
          </div>) : <p className="mt-4 text-[14px] text-muted-foreground"><Link href="/login" className="text-signal underline underline-offset-4">Sign in as an operator or society admin</Link> to move this batch.</p>}
      </Panel>

      {["curing", "ready"].includes(b.stage) && writer && <InspectionForm batch={b.code} onDone={refresh} />}
      {inspections.length > 0 && (
        <Panel className="mt-6" title="Latest inspection" right={gradeNow?.grade ? <span className="rounded-sm border border-good/40 bg-good-soft px-2 py-0.5 font-mono text-[12.5px] text-good">Grade {gradeNow.grade}</span> : <span className="rounded-sm border border-risk/40 bg-risk-soft px-2 py-0.5 font-mono text-[12.5px] text-risk">{lastInsp!.result}</span>}>
          <p className="text-[15px]">{lastInsp!.result === "pass" ? "Passed" : "Failed"} · {ago(lastInsp!.created_at)}{lastInsp!.gi != null ? ` · germination index ${Number(lastInsp!.gi).toFixed(0)} %` : ""}{lastInsp!.photos ? ` · ${lastInsp!.photos} photo` : ""}</p>
          {gradeNow && <><ul className="mt-3 space-y-1.5 text-[14.5px] text-muted-foreground">{gradeNow.evidence.map((x) => <li key={x} className="flex gap-2"><span className="mt-2.5 h-px w-2 shrink-0 bg-muted-foreground" aria-hidden />{x}</li>)}</ul><p className="mt-3 text-[14px] text-muted-foreground">{gradeNow.note}</p></>}
        </Panel>)}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Corrections" pad={false}>
          {corrections.length === 0 ? <div className="p-5"><EmptyState title="None yet">Every moisture correction is saved here with its before, its after and the outcome.</EmptyState></div> : (
            <ul className="divide-y divide-hairline">{corrections.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3"><div><p className="text-[15px]">{c.kind === "water" ? `${c.recommendation.amount} L water` : `${c.recommendation.amount} kg dry leaves`}</p><p className="font-mono text-[12.5px] text-muted-foreground">{c.before.moisture_pct} % → {c.after?.moisture_pct ?? "…"} % · {ago(c.created_at)}</p></div>
                <span className={cn("rounded-sm border px-2 py-0.5 font-mono text-[12px]", c.outcome === "improved" ? "border-good/40 text-good" : c.outcome === "pending" ? "border-hairline-strong text-muted-foreground" : "border-warn/50 text-warn")}>{c.outcome}</span></li>))}</ul>)}
        </Panel>
        <Panel title="Evidence" right={<span className="font-mono text-[12px] text-muted-foreground">head {b.head_seq} events</span>} pad={false}>
          <ul tabIndex={0} aria-label="Passport events, newest first" className="max-h-[420px] divide-y divide-hairline overflow-y-auto focus-visible:outline-2 focus-visible:outline-brand">{events.slice(0, 40).map((e) => (
            <li key={e.seq} className="flex items-center justify-between gap-3 px-4 py-2.5"><div className="min-w-0"><p className="truncate text-[14.5px]"><span className="font-mono text-[12.5px] text-muted-foreground">#{e.seq}</span> {e.type}</p><p className="truncate font-mono text-[11.5px] text-muted-foreground">{e.actor}</p></div><div className="text-right"><Hash value={e.hash} a={6} b={4} /><p className="font-mono text-[11px] text-muted-foreground">{ago(e.ts)}</p></div></li>))}</ul>
        </Panel>
      </div>
      {bags.length > 0 && <Panel className="mt-6" title="Bags" pad={false}><ul className="divide-y divide-hairline">{bags.map((x) => <li key={x.code} className="flex items-center justify-between px-4 py-3"><span className="font-mono text-[14px]">{x.code}</span><span className="font-mono text-[13px] text-muted-foreground">{(x.qty_g / 1000).toFixed(2)} kg · {x.status}</span></li>)}</ul></Panel>}
    </>
  );
}
const grade_ok = (i?: BatchResp["inspections"][number]) => !!i && i.result === "pass";

function PackageForm({ onGo, busy }: { onGo: (n: number) => void; busy: boolean }) {
  const [n, setN] = useState(3);
  return <div className="flex items-center gap-3"><label className="font-mono text-[13px] text-muted-foreground" htmlFor="bags">Bags</label><select id="bags" value={n} onChange={(e) => setN(Number(e.target.value))} className={cn(sel, "w-24")}>{[1, 2, 3, 4, 5, 6].map((x) => <option key={x}>{x}</option>)}</select><button disabled={busy} onClick={() => onGo(n)} className="h-11 rounded-md bg-brand px-5 text-[15px] font-medium text-brand-ink hover:bg-brand-hover disabled:opacity-45">Package</button></div>;
}

function InspectionForm({ batch, onDone }: { batch: string; onDone: () => void }) {
  const [f, setF] = useState({ colour: "dark_brown", smell: "earthy", texture: "crumbly", temperature_ok: true, no_visible_plastic: true });
  const [g, setG] = useState({ seeds: 10, germ_sample: 10, germ_control: 10, root_sample_mm: 46, root_control_mm: 54 });
  const [useG, setUseG] = useState(true);
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState<{ mime: string; b64: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const gi = useG ? germinationIndex(g) : null;
  const num = (k: keyof typeof g) => <input type="number" inputMode="decimal" min={0} value={g[k]} onChange={(e) => setG({ ...g, [k]: Number(e.target.value) })} className={sel} />;
  async function pick(file: File | undefined) {
    if (!file) return setPhoto(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return toast.error("Use a JPEG, PNG or WebP photo.");
    if (file.size > 300_000) return toast.error("Photo is over 300 KB. Take a smaller one.");
    const b64 = await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] ?? ""); r.readAsDataURL(file); });
    setPhoto({ mime: file.type, b64, name: file.name });
  }
  async function submit() {
    setBusy(true);
    const r = await post<{ result: string; grade: string | null; note: string }>(`/api/batches/${batch}/inspect`, { checklist: f, germination: useG ? g : undefined, notes: notes || undefined, photo: photo ? { mime: photo.mime, b64: photo.b64 } : undefined });
    if (r.ok) { toast[r.data.result === "pass" ? "success" : "error"](r.data.result === "pass" ? `Passed. Grade ${r.data.grade ?? "none yet"}. ${r.data.note}` : "Inspection failed. The batch stays in curing."); onDone(); }
    setBusy(false);
  }
  return (
    <Panel className="mt-6" title="Inspection" right={<span className="font-mono text-[12px] text-muted-foreground">checklist + germination test</span>}>
      <div className="grid gap-4 md:grid-cols-3">
        <label className="grid gap-1.5 text-[14px]">Colour<select className={sel} value={f.colour} onChange={(e) => setF({ ...f, colour: e.target.value })}><option value="dark_brown">Dark brown</option><option value="light_brown">Light brown</option><option value="other">Other</option></select></label>
        <label className="grid gap-1.5 text-[14px]">Smell<select className={sel} value={f.smell} onChange={(e) => setF({ ...f, smell: e.target.value })}><option value="earthy">Earthy</option><option value="sour">Sour</option><option value="ammonia">Ammonia</option><option value="none">None</option></select></label>
        <label className="grid gap-1.5 text-[14px]">Texture<select className={sel} value={f.texture} onChange={(e) => setF({ ...f, texture: e.target.value })}><option value="crumbly">Crumbly</option><option value="lumpy">Lumpy</option><option value="wet">Wet</option></select></label>
      </div>
      <div className="mt-4 flex flex-wrap gap-6 text-[15px]">
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-[var(--brand)]" checked={f.temperature_ok} onChange={(e) => setF({ ...f, temperature_ok: e.target.checked })} />Core is near ambient</label>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-[var(--brand)]" checked={f.no_visible_plastic} onChange={(e) => setF({ ...f, no_visible_plastic: e.target.checked })} />No visible plastic</label>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5 accent-[var(--brand)]" checked={useG} onChange={(e) => setUseG(e.target.checked)} />I did the germination test</label>
      </div>
      {useG && (<div className="mt-4 rounded-lg border border-hairline bg-surface-2/50 p-4"><p className="font-mono text-[12.5px] text-muted-foreground">Seeds in compost extract vs water (control). GI = (Gs/Gc) × (Ls/Lc) × 100</p>
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-5">{([["seeds", "Seeds"], ["germ_sample", "Germinated, compost"], ["germ_control", "Germinated, control"], ["root_sample_mm", "Root mm, compost"], ["root_control_mm", "Root mm, control"]] as const).map(([k, l]) => <label key={k} className="grid gap-1.5 text-[13px]">{l}{num(k)}</label>)}</div>
        <p className="mt-3 font-mono text-[15px]">Germination index: <b className={cn(gi !== null && gi >= 80 ? "text-good" : "text-warn")}>{gi === null ? "–" : `${gi.toFixed(0)} %`}</b> <span className="text-muted-foreground">(grade B needs 80 %, an assumed threshold)</span></p></div>)}
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="grid gap-1.5 text-[14px]">Notes (optional)<textarea maxLength={500} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="rounded-md border border-hairline-strong bg-surface px-3 py-2 text-[15px]" /></label>
        <label className="grid gap-1.5 text-[14px]">Photo (JPEG, PNG or WebP, under 300 KB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => pick(e.target.files?.[0])} className="h-11 rounded-md border border-hairline-strong bg-surface px-3 py-2 text-[14px]" />{photo && <span className="font-mono text-[12px] text-muted-foreground">{photo.name}</span>}</label>
      </div>
      <button disabled={busy} onClick={submit} className="mt-5 h-11 rounded-md bg-brand px-6 text-[15px] font-medium text-brand-ink hover:bg-brand-hover disabled:opacity-45">{busy ? "Saving…" : "Save inspection"}</button>
      <p className="mt-2 text-[13.5px] text-muted-foreground">The checklist decides pass or fail. Nobody can mark a failing checklist as a pass.</p>
    </Panel>
  );
}
