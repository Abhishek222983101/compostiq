"use client";
import Link from "next/link";
import { CornerFrame } from "@/components/ui/CornerFrame";
import { DataTag } from "@/components/kit";
import { PhaseGlyph } from "@/components/site/UnitChip";
import { phaseByKey } from "@/lib/phases";
import { ago, type FleetData } from "@/lib/ui/live";
import { cn } from "@/lib/utils";

const SOC: Record<string, string> = { PWI: "Powai Heights CHS", GKP: "Ghatkopar Garden CHS" };
const SINKS = [{ href: "/p/PWI-A-0041", label: "Passport", sub: "chain per batch" }, { href: "/market", label: "Market", sub: "graded compost" }, { href: "/s/PWI", label: "Compliance", sub: "annual return data" }];

/** Dark map: societies → units → what they feed. Dots move along a line each time a reading lands. Real units are ember; simulated are grey and tagged. */
export function FleetMap({ data }: { data?: FleetData }) {
  const units = data?.units ?? [];
  const soc = [...new Set(units.map((u) => u.society))];
  return (
    <CornerFrame tone="dark" label="" className="rounded-xl p-4 md:p-6">
      <div className="relative">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[12px] text-white/60">
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm border border-[#f08a5d] bg-[#f08a5d]/30" />ember: real unit</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm border border-white/40 bg-white/10" />grey: simulated, labelled</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm border border-[#f87171] bg-[#f87171]/30" />red: fault</span>
          <span className="ml-auto text-white/45">readings arrive as moving dots</span>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-[170px_1fr_190px] lg:gap-10">
          <div className="grid content-start gap-3">
            <p className="font-mono text-[12px] text-white/50">Societies</p>
            {soc.map((s) => <div key={s} className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-3"><p className="text-[15px]">{SOC[s] ?? s}</p><p className="font-mono text-[12px] text-white/50">{s} · {units.filter((u) => u.society === s).length} units</p></div>)}
          </div>
          <div className="relative grid gap-3 sm:grid-cols-2">
            <p className="font-mono text-[12px] text-white/50 sm:col-span-2">Units</p>
            {units.map((u, i) => {
              const p = phaseByKey(u.phase);
              const tone = u.status === "fault" ? "border-[#f87171]/60 bg-[#f87171]/10" : u.kind === "real" ? "border-[#f08a5d]/70 bg-[#f08a5d]/10" : "border-white/20 bg-white/[0.05]";
              return (
                <Link key={u.code} href={`/units/${u.code}`} className={cn("group relative rounded-lg border p-3 transition-colors hover:border-white/50", tone, u.status === "offline" && "opacity-55")}>
                  <span aria-hidden className="coin-run pointer-events-none absolute -right-3 top-1/2 size-2 rounded-full bg-[#f08a5d]" style={{ animationDelay: `${(i % 6) * 0.35}s`, ["--run" as string]: "28px" }} />
                  <div className="flex items-center justify-between"><span className="font-mono text-[14px] font-semibold">{u.code}</span>{u.kind === "real" ? <DataTag kind="live" /> : <DataTag kind="sim" />}</div>
                  <p className="mt-2 flex items-center gap-2 text-[15px]"><PhaseGlyph n={p.n} />{u.phase ? p.label : "No batch"}{u.status === "fault" && <span className="rounded-sm border border-[#f87171]/60 px-1.5 font-mono text-[11px] text-[#fca5a5]">{u.faults[0]}</span>}</p>
                  <p className="mt-1 font-mono text-[12.5px] text-white/60">{u.t_core != null ? `${u.t_core.toFixed(1)} °C` : "– °C"} · {u.moisture != null ? `${u.moisture.toFixed(0)} %` : "– %"} · {u.weight_kg != null ? `${u.weight_kg.toFixed(1)} kg` : "– kg"}</p>
                  <p className="mt-0.5 font-mono text-[11.5px] text-white/40">{u.last_seen ? ago(u.last_seen) : "never seen"}</p>
                </Link>
              );
            })}
          </div>
          <div className="grid content-start gap-3">
            <p className="font-mono text-[12px] text-white/50">What it feeds</p>
            {SINKS.map((s) => <Link key={s.label} href={s.href} className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-3 transition-colors hover:border-white/40"><p className="text-[15px]">{s.label}</p><p className="font-mono text-[12px] text-white/50">{s.sub}</p></Link>)}
          </div>
        </div>
        <p className="mt-5 font-mono text-[12px] text-white/40">polling every 20 s · simulated units are kept up to date by the same signed ingest a real unit uses</p>
      </div>
    </CornerFrame>
  );
}
