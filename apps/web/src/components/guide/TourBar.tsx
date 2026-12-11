/* eslint-disable react-hooks/set-state-in-effect -- localStorage is read after mount to avoid a hydration mismatch */
"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { STEP_DONE, TOUR, TOUR_KEY } from "./tour";

/** Slim bottom bar for the judge tour. On with ?tour=1 (remembered in localStorage), off with Exit or ?tour=0. */
export function TourBar() {
  const path = usePathname();
  const router = useRouter();
  const sp = useSearchParams();
  const [on, setOn] = useState(false);
  const [pulseAt, setPulseAt] = useState<string | null>(null);
  const pulse = pulseAt === path;
  const q = sp.get("tour");

  useEffect(() => {
    try {
      if (q === "1") localStorage.setItem(TOUR_KEY, "1");
      if (q === "0") localStorage.removeItem(TOUR_KEY);
      setOn(localStorage.getItem(TOUR_KEY) === "1");
    } catch { setOn(q === "1"); }
  }, [q, path]);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-tour", on);
    return () => document.documentElement.removeAttribute("data-tour");
  }, [on]);

  useEffect(() => {
    const h = () => setPulseAt(path);
    window.addEventListener(STEP_DONE, h);
    return () => window.removeEventListener(STEP_DONE, h);
  }, [path]);

  if (!on) return null;
  const i = TOUR.findIndex((s) => path === s.href || path.startsWith(s.href + "/"));
  const exit = () => { try { localStorage.removeItem(TOUR_KEY); } catch {} setOn(false); if (q) router.replace(path); };
  const bar = "fixed inset-x-2 bottom-2 z-50 mx-auto flex max-w-[980px] flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-ink/80 bg-ink px-3 py-2.5 text-bg shadow-[0_12px_40px_rgb(9_9_11/0.35)] md:inset-x-4 md:bottom-4 md:px-4";
  const ghost = "inline-flex h-9 items-center gap-1.5 rounded-[3px] px-2.5 text-[13px] text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white";

  // A page outside the eight stops (for example /ens): offer the way back.
  if (i < 0) {
    const done = path === "/ens" || path === "/bloxchain";
    return (
      <div role="region" aria-label="Judge tour" className={bar}>
        <p className="min-w-0 flex-1 text-[13.5px] leading-5 text-white/85"><span className="font-mono text-[11.5px] text-white/50">Judge tour</span><br />{done ? "Done. You have seen the eight stops. Sponsors: Hedera, ENS, Bloxchain." : "You stepped off the tour."}</p>
        <Link href={done ? "/proofs" : "/live"} className="inline-flex h-9 items-center gap-1.5 rounded-[3px] bg-white px-3 text-[13.5px] font-medium text-ink">{done ? "Back to Proofs" : "Back to the tour"} <ArrowRight className="size-4" aria-hidden /></Link>
        <button type="button" onClick={exit} className={ghost}><X className="size-4" aria-hidden /> Exit</button>
      </div>
    );
  }
  const step = TOUR[i];
  const prev = TOUR[i - 1];
  const next = TOUR[i + 1];
  return (
    <div role="region" aria-label="Judge tour" className={bar}>
      <div className="flex min-w-0 flex-1 basis-[260px] items-center gap-3">
        <div aria-hidden className="hidden h-8 w-px bg-white/20 sm:block" />
        <div className="min-w-0">
          <p className="font-mono text-[11.5px] tracking-wide text-white/55">Step {i + 1} of {TOUR.length} · {step.label}</p>
          <p className="mt-0.5 text-[13.5px] leading-5 text-white/90">{step.look}</p>
        </div>
      </div>
      <div className="flex w-full items-center gap-2 sm:w-auto">
        <div className="mr-1 hidden gap-0.5 md:flex" aria-hidden>{TOUR.map((_, n) => <span key={n} className={cn("h-1 w-4 rounded-full", n <= i ? "bg-white" : "bg-white/25")} />)}</div>
        {prev ? <Link href={prev.href} className={ghost}><ArrowLeft className="size-4" aria-hidden /> Back</Link> : <span className="w-2" />}
        {next ? (
          <Link href={next.href} className={cn("ml-auto inline-flex h-9 items-center gap-1.5 rounded-[3px] bg-white px-3.5 text-[13.5px] font-medium text-ink transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-white sm:ml-0", pulse && "tour-pulse")}>
            Next: {next.label} <ArrowRight className="size-4" aria-hidden />
          </Link>
        ) : (
          <Link href="/ens" className={cn("ml-auto inline-flex h-9 items-center gap-1.5 rounded-[3px] bg-white px-3.5 text-[13.5px] font-medium text-ink sm:ml-0", pulse && "tour-pulse")}>
            <Check className="size-4" aria-hidden /> Done. See ENS and Bloxchain
          </Link>
        )}
        <button type="button" onClick={exit} className={ghost} aria-label="Exit the tour"><X className="size-4" aria-hidden /><span className="hidden sm:inline">Exit</span></button>
      </div>
      <style>{`.tour-pulse{animation:tour-pulse 1.1s ease-in-out infinite}@keyframes tour-pulse{0%,100%{box-shadow:0 0 0 0 rgb(255 255 255/.7)}50%{box-shadow:0 0 0 8px rgb(255 255 255/0)}}@media (prefers-reduced-motion:reduce){.tour-pulse{animation:none;outline:2px solid #fff;outline-offset:2px}}`}</style>
    </div>
  );
}
