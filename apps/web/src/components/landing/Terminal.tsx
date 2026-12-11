"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { DotGrid } from "@/components/ui/DotGrid";
import { cn } from "@/lib/utils";

/* Dark dotted terminal with tabs and a typing animation. Text arrives in chunks so long blocks stay under ~2.5 s. */
export type TermTab = { id: string; label: string; code: string };

export function Terminal({ tabs, className }: { tabs: TermTab[]; className?: string }) {
  const [id, setId] = useState(tabs[0].id);
  const [n, setN] = useState(0);
  const [copied, setCopied] = useState(false);
  const code = tabs.find((t) => t.id === id)!.code;
  const raf = useRef(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setTimeout(() => setN(code.length), 0); return; }
    setTimeout(() => setN(0), 0);
    const t0 = performance.now();
    const total = Math.min(2400, code.length * 14);
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / total);
      setN(Math.round(code.length * k));
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [code]);

  const shown = code.slice(0, n).split("\n");
  return (
    <div className={cn("relative overflow-hidden rounded-xl bg-[#0a0b10] text-white", className)}>
      <DotGrid className="text-white/[0.15]" size={14} />
      <div className="relative flex items-center justify-between border-b border-white/10 px-3 py-2.5 md:px-5">
        <div role="tablist" className="flex gap-1">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={t.id === id} onClick={() => setId(t.id)} className={cn("h-10 rounded-full px-4 font-mono text-[14px] transition-colors", t.id === id ? "bg-white text-ink" : "text-white/65 hover:text-white")}>{t.label}</button>
          ))}
        </div>
        <button aria-label="Copy" onClick={() => { void navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1400); }} className="grid size-10 place-items-center rounded-full text-white/65 hover:text-white">
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        </button>
      </div>
      <pre tabIndex={0} aria-label="Code sample" className="relative min-h-[300px] overflow-x-auto p-5 font-mono text-[14px] leading-[1.75] md:p-7 md:text-[15px]">
        {shown.map((l, i) => (
          <div key={i} className={l.trimStart().startsWith("#") ? "text-white/45" : undefined}>
            {l || " "}{i === shown.length - 1 && <span className="blink ml-0.5 inline-block h-[1.05em] w-[0.55ch] translate-y-[3px] bg-white" />}
          </div>
        ))}
      </pre>
    </div>
  );
}
