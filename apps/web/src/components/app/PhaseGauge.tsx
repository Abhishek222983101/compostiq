import { PHASES, phaseByKey } from "@/lib/phases";
import { cn } from "@/lib/utils";

const polar = (cx: number, cy: number, r: number, deg: number) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)] as const;
const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => { const [x0, y0] = polar(cx, cy, r, a0), [x1, y1] = polar(cx, cy, r, a1); return `M${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)}`; };

/** Four segments, one per compost phase. The shape-coded glyphs in the header chip and this gauge tell the phase without colour. */
export function PhaseGauge({ phase, core, dt, day, className }: { phase?: string | null; core?: number | null; dt?: number | null; day?: number | null; className?: string }) {
  const cur = phaseByKey(phase);
  const mid = 180 + cur.n * 45 + 22.5;
  const [nx, ny] = polar(200, 190, 112, mid);
  return (
    <div className={cn("text-center", className)}>
      <svg viewBox="0 0 400 230" className="mx-auto w-full max-w-[460px]" role="img" aria-label={`Phase ${cur.label}`}>
        {PHASES.map((p) => { const a0 = 180 + p.n * 45 + 2, a1 = 180 + p.n * 45 + 43; const on = p.n === cur.n; const [lx, ly] = polar(200, 190, 168, a0 + 20.5);
          return <g key={p.key}><path d={arc(200, 190, 140, a0, a1)} fill="none" strokeWidth={on ? 26 : 18} strokeLinecap="butt" stroke={on ? p.color : "var(--surface-2)"} style={{ transition: "stroke-width .3s var(--ease)" }} /><text x={lx} y={ly} textAnchor="middle" className={cn("font-mono text-[13px]", on ? "fill-ink font-semibold" : "fill-muted-foreground")}>{p.short}</text></g>; })}
        <line x1="200" y1="190" x2={nx} y2={ny} stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" style={{ transition: "all .6s var(--ease)" }} />
        <circle cx="200" cy="190" r="9" className="fill-surface stroke-ink" strokeWidth="3" />
      </svg>
      <p className="font-display -mt-2 text-[64px] leading-none" style={{ color: cur.color }}>{cur.label}</p>
      <p className="mx-auto mt-2 max-w-[40ch] text-[15px] text-muted-foreground">{cur.does}</p>
      <dl className="mx-auto mt-5 grid max-w-[420px] grid-cols-3 gap-4 border-t border-hairline pt-4 text-center">
        {[["Core", core != null ? `${core.toFixed(1)} °C` : "–"], ["Above ambient", dt != null ? `${dt.toFixed(1)} °C` : "–"], ["Day", day != null ? `${Math.floor(day / 24) + 1}` : "–"]].map(([k, v]) => <div key={k}><dt className="font-mono text-[12px] text-muted-foreground">{k}</dt><dd className="font-mono text-[22px] tabular-nums">{v}</dd></div>)}
      </dl>
    </div>
  );
}
