"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { CornerFrame } from "@/components/ui/CornerFrame";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: "sense", label: "Sense", caption: "The unit weighs and reads every minute, and signs what it reads." },
  { id: "correct", label: "Correct", caption: "Too dry? The engine does the maths, a person approves, the unit checks again." },
  { id: "estimate", label: "Estimate", caption: "A temperature curve becomes a range with reasons, never one number." },
  { id: "prove", label: "Prove", caption: "A QR on the bag opens the whole history. Verify it yourself." },
] as const;
const MS = 5200;

function Card({ title, children, caption, tone = "plain" }: { title: string; children: React.ReactNode; caption: string; tone?: "plain" | "brand" | "est" }) {
  return (
    <div className={cn("flex min-w-0 flex-col rounded-lg border bg-surface p-4", tone === "brand" ? "border-brand/50 shadow-[0_0_0_3px_var(--brand-soft)]" : tone === "est" ? "border-dashed border-estimate" : "border-hairline-strong")}>
      <p className="font-mono text-[13px] text-muted-ink">{title}</p>
      <div className="my-4 grid min-h-[132px] flex-1 place-items-center">{children}</div>
      <p className="border-t border-hairline pt-3 text-[15px] leading-6">{caption}</p>
    </div>
  );
}
const Pill = ({ children, tone }: { children: React.ReactNode; tone?: "good" | "warn" | "est" | "brand" }) => (
  <span className={cn("rounded-md border px-2.5 py-1 font-mono text-[13px]", tone === "good" && "border-good/40 bg-good-soft text-good", tone === "warn" && "border-warn/40 bg-warn-soft text-warn", tone === "est" && "border-dashed border-estimate bg-estimate-soft text-estimate", tone === "brand" && "border-brand/40 bg-brand-soft text-brand", !tone && "border-hairline-strong bg-surface-2")}>{children}</span>
);
function Meter({ v, band = [50, 60], label }: { v: number; band?: [number, number]; label: string }) {
  return (
    <div className="w-full font-mono text-[13px]">
      <div className="relative h-3 rounded-full bg-surface-2">
        <span className="absolute inset-y-0 rounded-full bg-good-soft ring-1 ring-good/30" style={{ left: `${band[0]}%`, width: `${band[1] - band[0]}%` }} />
        <span className="absolute -top-1 h-5 w-1 rounded-full bg-ink transition-[left] duration-1000 ease-out" style={{ left: `${v}%` }} />
      </div>
      <p className="mt-2 flex justify-between text-muted-ink"><span>{label}</span><span className="text-ink">{v} %</span></p>
    </div>
  );
}
function Curve({ est }: { est?: boolean }) {
  const pts = "0,70 10,64 20,42 30,24 40,18 50,22 60,36 70,52 80,60";
  return (
    <svg viewBox="0 0 160 84" className="w-full" aria-label="Temperature curve">
      <rect x="22" y="14" width="40" height="56" className="fill-brand-soft" />
      <polyline points={pts} fill="none" stroke="var(--ink)" strokeWidth="1.8" />
      {est && <polyline points="80,60 100,66 120,70 140,72" fill="none" className="est-line" strokeWidth="1.8" />}
      <line x1="0" y1="78" x2="160" y2="78" stroke="var(--hairline-strong)" />
    </svg>
  );
}

export function StoryPanel({ live }: { live?: { core?: number; events?: number } }) {
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((x) => (x + 1) % STEPS.length), MS);
    return () => clearTimeout(t);
  }, [i, auto]);
  const s = STEPS[i]!;
  return (
    <CornerFrame label="live demo" className="border border-hairline">
      <div className="relative p-4 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="How CompostIQ works" className="flex flex-wrap gap-1.5">
            {STEPS.map((x, k) => (
              <button key={x.id} role="tab" aria-selected={k === i} onClick={() => { setI(k); setAuto(false); }}
                className={cn("relative inline-flex h-11 items-center gap-2 overflow-hidden rounded-full border px-4 text-[15px] transition-colors", k === i ? "border-ink bg-ink text-bg" : "border-hairline-strong bg-surface hover:border-ink/40")}>
                <span className="font-mono text-[12px] opacity-60">{k + 1}</span>{x.label}
                {k === i && auto && <span key={i} className="dg-fill absolute inset-x-0 bottom-0 h-[3px] bg-brand" style={{ animationDuration: `${MS}ms` }} />}
              </button>
            ))}
          </div>
          <button onClick={() => { setI(0); setAuto(true); }} className="inline-flex h-11 items-center gap-2 rounded-full border border-hairline-strong bg-surface px-4 text-[15px] hover:border-ink/40"><RotateCcw className="size-4" aria-hidden />Replay</button>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3" key={s.id} aria-live="polite">
          {s.id === "sense" && (<>
            <Card title="the bin" caption="Peels go in. The load cell sees +3.4 kg."><div className="text-center"><p className="font-display text-[44px] leading-none">+3.4 kg</p><p className="mt-1 font-mono text-[13px] text-muted-ink">intake · lid closed</p></div></Card>
            <Card title="the unit" tone="brand" caption="Every batch of readings is signed and numbered."><div className="grid gap-1.5 font-mono text-[13px]"><Pill>core {live?.core?.toFixed(1) ?? "41.2"} °C</Pill><Pill>moisture 53.0 %</Pill><Pill tone="brand">sig v1=9f3a…c1</Pill></div></Card>
            <Card title="the server" caption="Wrong signature, replay or gap: set aside, never stored."><div className="grid gap-1.5 font-mono text-[13px]"><Pill tone="good">✓ signature</Pill><Pill tone="good">✓ sequence 4927</Pill><Pill tone="warn">✕ replay → quarantine</Pill></div></Card>
          </>)}
          {s.id === "correct" && (<>
            <Card title="the unit" caption="Moisture 38 %, below the 50 to 60 % band."><Meter v={38} label="moisture" /></Card>
            <Card title="operator phone" tone="brand" caption="The formula and its inputs are on the card."><div className="w-full max-w-[200px] rounded-xl border border-hairline-strong p-3 text-center"><p className="font-mono text-[12px] text-muted-ink">W = M(t−m)/(1−t)</p><p className="font-display my-1 text-[34px] leading-none">1.1 L</p><span className="mt-1 inline-block rounded-md bg-brand px-4 py-2 text-[14px] font-medium text-brand-ink">Approve</span></div></Card>
            <Card title="re-check, ten minutes later" caption="Before, after and the outcome go into the passport."><Meter v={53} label="moisture · improved" /></Card>
          </>)}
          {s.id === "estimate" && (<>
            <Card title="measured" caption="Solid line: what the probes saw."><Curve /></Card>
            <Card title="the engine" tone="brand" caption="Phase from the curve, speed from the compost model."><div className="grid gap-1.5 font-mono text-[13px]"><Pill tone="warn">Thermophilic → cooling</Pill><Pill>Heat 4 °C above ambient, falling</Pill><Pill>55 °C held for 4.7 days</Pill></div></Card>
            <Card title="estimate" tone="est" caption="A range, with reasons, labelled as an estimate."><div className="text-center"><Pill tone="est">Estimate</Pill><p className="font-display mt-2 text-[40px] leading-none">9 to 14 days</p><Curve est /></div></Card>
          </>)}
          {s.id === "prove" && (<>
            <Card title="the bag" caption="A QR with the batch code."><div className="grid size-24 grid-cols-5 gap-0.5 rounded bg-white p-1.5 ring-1 ring-hairline-strong">{Array.from({ length: 25 }, (_, k) => <span key={k} className={cn("rounded-[1px]", [0,1,2,4,5,6,10,12,14,18,20,22,23,24,8,16].includes(k) ? "bg-ink" : "bg-transparent")} />)}</div></Card>
            <Card title="a phone, scanning" tone="brand" caption="Verify recomputes every hash in the browser."><div className="grid gap-1 font-mono text-[12px] text-muted-ink">{["batch_opened", "intake ×3", "readings_hour ×600", "inspection", "harvest"].map((x, k) => <span key={x} className="fade-up" style={{ animationDelay: `${k * 160}ms` }}>✓ {x}</span>)}</div></Card>
            <Card title="the seal" caption="Change one event and the chain breaks at that exact one."><div className="stamp-in grid size-28 -rotate-6 place-items-center rounded-full border-[3px] border-stamp/80 text-center font-mono text-[12px] font-semibold leading-tight text-stamp"><span>CHAIN<br />INTACT<br /><span className="text-[11px] font-normal">{live?.events ?? 673} events</span></span></div></Card>
          </>)}
        </div>
        <p className="mt-6 border-t border-hairline pt-4 text-[17px]"><span className="font-mono text-[13px] text-muted-ink">{i + 1}/4 · {s.label}</span>  {s.caption}</p>
      </div>
    </CornerFrame>
  );
}
