"use client";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Droplets, ClipboardCheck, RefreshCcw, Plus, TriangleAlert } from "lucide-react";
import { DataTag, EmptyState, Skeleton } from "@/components/kit";
import { PhaseGlyph } from "@/components/site/UnitChip";
import { phaseByKey } from "@/lib/phases";
import { useLive, type FleetData } from "@/lib/ui/live";
import { useMe } from "@/lib/ui/session";
import { post } from "@/lib/ui/api";
import { BAND } from "@ciq/engine";
import { cn } from "@/lib/utils";

type Lang = "en" | "hi" | "mr";
const T = {
  stir: { en: "Stir the bin", hi: "डिब्बे को हिलाएँ", mr: "डबा हलवा" },
  water: { en: (x: number) => `Add ${x} L of water`, hi: (x: number) => `${x} लीटर पानी डालें`, mr: (x: number) => `${x} लिटर पाणी घाला` },
  dry: { en: (x: number) => `Add ${x} kg dry leaves`, hi: (x: number) => `${x} किलो सूखे पत्ते डालें`, mr: (x: number) => `${x} किलो सुकी पाने घाला` },
  inspect: { en: "Time to inspect", hi: "जाँच का समय", mr: "तपासणीची वेळ" },
  fresh: { en: "Start a new batch", hi: "नया बैच शुरू करें", mr: "नवीन बॅच सुरू करा" },
};
type BatchLite = { code: string; state?: { stir?: { due: boolean; urgent: boolean; reason: string }; recommendation?: { kind: string; amount: number; unit: string; reason: string } | null; estimate?: { suggestion: string }; moisture_pct?: number | null }; stage: string; unit: string };

export function OpsClient() {
  const { me, loading: meLoading } = useMe();
  const { data: fleet } = useLive<FleetData>(me ? `/api/data/fleet${me.society ? `?society=${me.society}` : ""}` : null, 15000);
  const { data: bl } = useLive<{ rows: BatchLite[] }>(me ? "/api/data/batches" : null, 15000);
  const [lang, setLang] = useState<Lang>("en");
  const [busy, setBusy] = useState<string | null>(null);
  if (meLoading) return <Skeleton className="h-64" />;
  if (!me || !["operator", "society_admin", "platform_admin"].includes(me.role)) return <EmptyState title="This is the operator's screen" action={<Link href="/login" className="inline-flex h-11 items-center rounded-md bg-brand px-5 text-[15px] font-medium text-brand-ink">Sign in as an operator</Link>}>Sign in to see today&apos;s tasks for your society&apos;s units.</EmptyState>;
  const byCode = new Map((bl?.rows ?? []).map((b) => [b.code, b]));
  type Task = { id: string; icon: React.ReactNode; text: string; sub: string; unit: string; cta: string; run?: () => Promise<void>; href?: string; urgent?: boolean };
  const tasks: Task[] = [];
  for (const u of fleet?.units ?? []) {
    const b = u.batch ? byCode.get(u.batch) : undefined;
    for (const f of u.faults) tasks.push({ id: `${u.code}-${f}`, icon: <TriangleAlert className="size-5 text-risk" aria-hidden />, text: `${u.code}: ${f.replaceAll("_", " ").toLowerCase()}`, sub: "Open the unit for the suggested action.", unit: u.code, cta: "Open unit", href: `/units/${u.code}`, urgent: true });
    if (!u.batch) { tasks.push({ id: `${u.code}-new`, icon: <Plus className="size-5" aria-hidden />, text: T.fresh[lang], sub: `${u.code} has no open batch.`, unit: u.code, cta: "Start", run: async () => { const r = await post(`/api/units/${u.code}/batches`, { source: "Wing kitchens" }); if (r.ok) toast.success("New batch opened. Its passport starts now."); } }); continue; }
    const s = b?.state;
    if (s?.stir?.due) tasks.push({ id: `${u.code}-stir`, icon: <RefreshCcw className="size-5" aria-hidden />, text: T.stir[lang], sub: s.stir.reason, unit: u.code, cta: "Stir 2 min", urgent: s.stir.urgent, run: async () => { const r = await post(`/api/units/${u.code}/commands`, { kind: "stir", secs: 120 }); if (r.ok) toast.success("Sent. The unit checks the lid first."); } });
    const r = s?.recommendation;
    if (r && r.kind !== "none") tasks.push({ id: `${u.code}-rec`, icon: <Droplets className="size-5 text-estimate" aria-hidden />, text: (r.kind === "water" ? T.water : T.dry)[lang](r.amount), sub: r.reason, unit: u.code, cta: "Review", href: `/correct?batch=${u.batch}` });
    if (b?.stage === "curing" && s?.estimate?.suggestion === "inspect_now") tasks.push({ id: `${u.code}-insp`, icon: <ClipboardCheck className="size-5" aria-hidden />, text: T.inspect[lang], sub: "The estimate window is open. Run the checklist and the germination test.", unit: u.code, cta: "Inspect", href: `/b/${u.batch}` });
  }
  tasks.sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="font-mono text-[13px] text-muted-foreground">{me.name} · {me.society ?? "all societies"}</p>
        <div role="group" aria-label="Language" className="inline-flex overflow-hidden rounded-md border border-hairline-strong">{([["en", "English"], ["hi", "हिंदी"], ["mr", "मराठी"]] as const).map(([k, l]) => <button key={k} onClick={() => setLang(k)} aria-pressed={lang === k} className={cn("h-11 px-4 text-[15px]", lang === k ? "bg-ink text-bg" : "bg-surface hover:bg-surface-2")}>{l}</button>)}</div></div>
      {!fleet ? <Skeleton className="mt-6 h-48" /> : tasks.length === 0 ? <div className="mt-6"><EmptyState title="All done">Nothing needs a person right now. Every bin is inside its band and on its stir schedule.</EmptyState></div> : (
        <ul className="mt-6 grid gap-3 md:grid-cols-2" aria-live="polite">{tasks.map((t) => (
          <li key={t.id} className={cn("flex flex-col rounded-xl border bg-surface p-5", t.urgent ? "border-risk/50" : "border-hairline")}>
            <div className="flex items-center justify-between"><span className="inline-flex items-center gap-2 font-mono text-[12.5px] text-muted-foreground">{t.icon}{t.unit}</span><DataTag kind="sim" /></div>
            <p className="font-display mt-3 text-[30px] leading-[1.05]">{t.text}</p><p className="mt-2 flex-1 text-[14.5px] leading-6 text-muted-foreground">{t.sub}</p>
            {t.href ? <Link href={t.href} className="mt-4 inline-flex h-12 items-center justify-center rounded-md bg-brand px-5 text-[16px] font-medium text-brand-ink hover:bg-brand-hover">{t.cta}</Link>
              : <button disabled={busy === t.id} onClick={async () => { setBusy(t.id); await t.run?.(); setBusy(null); }} className="mt-4 h-12 rounded-md bg-brand px-5 text-[16px] font-medium text-brand-ink hover:bg-brand-hover disabled:opacity-50">{busy === t.id ? "…" : t.cta}</button>}
          </li>))}</ul>)}
      <p className="mt-6 font-mono text-[12px] text-muted-foreground">Band {BAND.low} to {BAND.high} % moisture · Hindi and Marathi lines are first drafts, to be checked by a native speaker.</p>
      <ul className="sr-only">{(fleet?.units ?? []).map((u) => <li key={u.code}><PhaseGlyph n={phaseByKey(u.phase).n} />{u.code}</li>)}</ul>
    </>
  );
}
