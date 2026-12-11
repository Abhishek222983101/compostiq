"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { ProofChip } from "@/components/kit";
import { CornerFrame } from "@/components/ui/CornerFrame";
import type { Proof, Status } from "@/content/proofs";
import { cn } from "@/lib/utils";

const AREAS = ["All", "Unit", "Engine", "Passport", "Market", "Compliance", "Platform"] as const;
const ST: { id: Status | "any"; label: string }[] = [{ id: "any", label: "Any status" }, { id: "proven", label: "Proven" }, { id: "simulated", label: "Works on simulated units" }, { id: "video", label: "In the video" }, { id: "future", label: "Future" }];
const tone: Record<Status, string> = { proven: "border-good/40 bg-good-soft text-good", simulated: "border-estimate/50 bg-estimate-soft text-estimate", video: "border-warn/50 bg-warn-soft text-warn", future: "border-hairline-strong text-muted-foreground" };

export function ProofsClient({ rows }: { rows: Proof[] }) {
  const [area, setArea] = useState<(typeof AREAS)[number]>("All");
  const [st, setSt] = useState<Status | "any">("any");
  const shown = rows.filter((r) => (area === "All" || r.area === area) && (st === "any" || r.status === st));
  const n = (s: Status) => rows.filter((r) => r.status === s).length;
  const real = n("proven") + n("simulated");
  return (
    <>
      <CornerFrame label="problem statement 02" className="border border-hairline"><div className="relative p-5 md:p-8">
        <p className="font-display text-[84px] leading-none md:text-[120px]">{real}<span className="text-muted-foreground"> / {rows.length}</span></p>
        <p className="mt-2 text-[18px]">lines with a proof that opens</p>
        <p className="mt-3 text-[16px] text-muted-foreground"><b className="text-ink">{n("proven")}</b> proven · <b className="text-ink">{n("simulated")}</b> work on simulated units · <b className="text-ink">{n("video")}</b> need the real unit (in the video) · <b className="text-ink">{n("future")}</b> future scope</p>
      </div></CornerFrame>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Area">{AREAS.map((a) => <button key={a} onClick={() => setArea(a)} aria-pressed={area === a} className={cn("h-11 rounded-md border px-4 text-[15px]", area === a ? "border-ink bg-ink text-bg" : "border-hairline-strong bg-surface hover:border-ink/40")}>{a}</button>)}</div>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Status">{ST.map((s) => <button key={s.id} onClick={() => setSt(s.id)} aria-pressed={st === s.id} className={cn("h-11 rounded-md border px-4 text-[15px]", st === s.id ? "border-ink bg-ink text-bg" : "border-hairline-strong bg-surface hover:border-ink/40")}>{s.label}</button>)}</div>
      <ul className="mt-6 divide-y divide-hairline overflow-hidden rounded-lg border border-hairline bg-surface">
        {shown.map((r) => (
          <li key={r.id} className="grid gap-3 p-5 md:grid-cols-[90px_1.2fr_1fr] md:gap-6">
            <div><p className="font-display text-[34px] leading-none">{r.id}</p><span className="mt-2 inline-block rounded-sm border border-hairline-strong px-1.5 font-mono text-[11px] tracking-wide">{r.area.toUpperCase()}</span></div>
            <div><p className="text-[17px] font-medium leading-6">{r.ps}</p><p className="mt-1.5 text-[15px] leading-6 text-muted-foreground">{r.what}</p><span className={cn("mt-3 inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[12.5px] font-semibold", tone[r.status])}>{r.status === "proven" && <Check className="size-3.5" aria-hidden />}{ST.find((x) => x.id === r.status)?.label}</span></div>
            <div><div className="flex flex-wrap gap-2">{r.links.map((l) => <ProofChip key={l.label} href={l.href} label={l.label} />)}</div>{r.note && <p className="mt-2 text-[13.5px] leading-5 text-muted-foreground">{r.note}</p>}</div>
          </li>))}
        {shown.length === 0 && <li className="p-8 text-center text-muted-foreground">No rows match.</li>}
      </ul>
    </>
  );
}
