"use client";
import Link from "next/link";
import { useLive, type FleetData } from "@/lib/ui/live";
import { phaseByKey } from "@/lib/phases";
import { cn } from "@/lib/utils";

/** Header chip: the real unit's phase and core temperature. Says "Simulated" when the real unit is silent. Shape differs per phase. */
export function PhaseGlyph({ n, className }: { n: number; className?: string }) {
  const c = phaseByKey(["mesophilic", "thermophilic", "cooling", "curing"][n]).color;
  return (
    <svg viewBox="0 0 12 12" className={cn("size-3", className)} aria-hidden>
      {n === 0 && <circle cx="6" cy="6" r="4.5" fill={c} />}
      {n === 1 && <path d="M6 1l5.5 10h-11z" fill={c} />}
      {n === 2 && <path d="M6 1l5 5-5 5-5-5z" fill={c} />}
      {n === 3 && <rect x="1.5" y="1.5" width="9" height="9" fill={c} />}
    </svg>
  );
}

export function UnitChip({ className }: { className?: string }) {
  const { data, error, loading, stale } = useLive<FleetData>("/api/data/fleet", 15000);
  if (!data && error) return <Link href="/live" className={cn("inline-flex h-8 items-center rounded-sm border border-hairline-strong px-2.5 font-mono text-[12px] text-muted-foreground", className)}>unit: retrying</Link>;
  if (loading || !data) return <span className={cn("inline-flex h-8 w-24 animate-pulse rounded-sm bg-surface-2", className)} aria-hidden />;
  const real = data.units.find((u) => u.kind === "real");
  const live = real && real.status === "online" && real.t_core != null;
  const p = phaseByKey(real?.phase);
  return (
    <Link href={real ? `/units/${real.code}` : "/live"} role="status" aria-live="polite"
      title={live ? `${real!.code} is ${p.label}. Open the unit.` : "The real unit is quiet. Showing simulated units."}
      className={cn("inline-flex h-8 items-center gap-1.5 rounded-sm border px-2.5 font-mono text-[12px] transition-colors hover:bg-surface-2", live ? "" : "border-hairline-strong text-muted-foreground", className)}
      style={live ? { borderColor: `color-mix(in oklab, ${p.color} 45%, transparent)`, color: p.color } : undefined}>
      {live ? <>
        <PhaseGlyph n={p.n} />
        <span className="font-semibold">{real!.code}</span>
        <span>{real!.t_core!.toFixed(0)} °C</span>
        <span className="hidden sm:inline">{p.label}</span>
      </> : <><span className="size-1.5 rounded-full bg-sim" aria-hidden /><span>Simulated</span></>}
      {stale && <span className="text-warn">stale</span>}
    </Link>
  );
}
