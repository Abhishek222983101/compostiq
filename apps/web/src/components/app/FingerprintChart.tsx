"use client";
import { useMemo, useState } from "react";
import type { Estimate } from "@ciq/engine";
import { cn } from "@/lib/utils";

type Pt = { ts: number; core: number | null; amb: number | null };
export type Marker = { ts: number; type: string };
const W = 800, H = 300, L = 44, R = 16, T = 16, B = 34;
const fmt = (ms: number) => new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** The batch's temperature fingerprint: measured core (solid ink) and ambient (thin), thermophilic band, event markers, and the estimate as a DASHED slate continuation. */
export function FingerprintChart({ points, markers = [], estimate, className, label = "Core temperature over the batch" }: { points: Pt[]; markers?: Marker[]; estimate?: Estimate | null; className?: string; label?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const g = useMemo(() => {
    const pts = points.filter((p) => p.core !== null);
    if (pts.length < 2) return null;
    const t0 = pts[0]!.ts, t1 = pts[pts.length - 1]!.ts;
    const extra = estimate?.days_to_ready ? estimate.days_to_ready.high * 86400_000 : 0;
    const t1x = t1 + Math.min(extra, 20 * 86400_000);
    const x = (t: number) => L + ((t - t0) / (t1x - t0)) * (W - L - R);
    const y = (v: number) => T + (1 - (v - 15) / 55) * (H - T - B);
    const line = (key: "core" | "amb") => points.filter((p) => p[key] !== null).map((p, i) => `${i ? "L" : "M"}${x(p.ts).toFixed(1)},${y(p[key] as number).toFixed(1)}`).join("");
    const hot: [number, number][] = []; let s: number | null = null;
    for (const p of pts) { if (p.core! >= 45 && s === null) s = p.ts; if (p.core! < 45 && s !== null) { hot.push([s, p.ts]); s = null; } }
    if (s !== null) hot.push([s, t1]);
    const last = pts[pts.length - 1]!;
    const lastAmb = [...points].reverse().find((p) => p.amb !== null)?.amb ?? 28;
    const est = estimate?.days_to_ready && estimate.days_to_ready.mid > 0 ? { x0: x(last.ts), y0: y(last.core!), x1: x(t1 + estimate.days_to_ready.mid * 86400_000), y1: y(lastAmb + 2), xl: x(t1 + estimate.days_to_ready.low * 86400_000), xh: x(Math.min(t1x, t1 + estimate.days_to_ready.high * 86400_000)) } : null;
    return { pts, t0, t1, t1x, x, y, core: line("core"), amb: line("amb"), hot, est, last };
  }, [points, estimate]);
  if (!g) return <div className={cn("grid h-[200px] place-items-center rounded-lg border border-dashed border-hairline-strong text-[14px] text-muted-foreground", className)}>Not enough readings yet to draw a curve.</div>;
  const yTicks = [20, 30, 40, 50, 60, 70];
  const dayTicks = Array.from({ length: 6 }, (_, i) => g.t0 + (i / 5) * (g.t1 - g.t0));
  const mk = markers.filter((m) => m.ts >= g.t0 && m.ts <= g.t1);
  const hp = hover === null ? null : g.pts[hover];
  const summary = `${label}: started ${g.pts[0]!.core!.toFixed(0)} °C, peak ${Math.max(...g.pts.map((p) => p.core!)).toFixed(0)} °C, now ${g.last.core!.toFixed(1)} °C.${estimate?.days_to_ready ? ` Estimate: ready in ${estimate.days_to_ready.low} to ${estimate.days_to_ready.high} days.` : ""}`;
  return (
    <figure className={cn("w-full", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary} className="w-full touch-none select-none"
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; const t = g.t0 + ((px - L) / (W - L - R)) * (g.t1x - g.t0); let best = 0, bd = Infinity; g.pts.forEach((p, i) => { const d = Math.abs(p.ts - t); if (d < bd) { bd = d; best = i; } }); setHover(px < L || px > g.x(g.t1) + 4 ? null : best); }}
        onPointerLeave={() => setHover(null)}>
        {g.hot.map(([a, b], i) => <rect key={i} x={g.x(a)} y={T} width={Math.max(1, g.x(b) - g.x(a))} height={H - T - B} className="fill-brand-soft" />)}
        {yTicks.map((v) => <g key={v}><line x1={L} x2={W - R} y1={g.y(v)} y2={g.y(v)} stroke="var(--hairline)" /><text x={L - 8} y={g.y(v) + 4} textAnchor="end" className="fill-muted-foreground font-mono text-[11px]">{v}</text></g>)}
        <line x1={L} x2={W - R} y1={g.y(55)} y2={g.y(55)} stroke="var(--brand)" strokeOpacity="0.35" strokeDasharray="2 4" />
        <text x={W - R - 2} y={g.y(55) - 4} textAnchor="end" className="fill-brand font-mono text-[10px]">55 °C pathogen line</text>
        {dayTicks.map((t, i) => <text key={i} x={g.x(t)} y={H - 10} textAnchor={i === 0 ? "start" : i === 5 ? "end" : "middle"} className="fill-muted-foreground font-mono text-[11px]">{fmt(t)}</text>)}
        <path d={g.amb} fill="none" stroke="var(--ink-muted)" strokeWidth="1" strokeOpacity="0.55" />
        <path d={g.core} fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
        {g.est && (<g>
          <rect x={g.est.xl} y={T} width={Math.max(2, g.est.xh - g.est.xl)} height={H - T - B} fill="var(--estimate-soft)" />
          <path d={`M${g.est.x0},${g.est.y0} Q${(g.est.x0 + g.est.x1) / 2},${g.est.y0} ${g.est.x1},${g.est.y1}`} fill="none" className="est-line" strokeWidth="2" />
          <text x={(g.est.xl + g.est.xh) / 2} y={T + 12} textAnchor="middle" className="fill-estimate font-mono text-[10px]">Estimate</text>
        </g>)}
        {mk.map((m, i) => {
          const px = g.x(m.ts);
          if (m.type === "spray_done") return <path key={i} d={`M${px},${H - B - 4} l-3.5,-7 h7 z`} className="fill-estimate" />;
          if (m.type === "stir_done" || m.type === "stir_manual") return <circle key={i} cx={px} cy={H - B - 6} r="2.4" className="fill-ink" />;
          if (m.type === "correction") return <rect key={i} x={px - 3} y={H - B - 16} width="6" height="6" transform={`rotate(45 ${px} ${H - B - 13})`} className="fill-good" />;
          if (m.type === "stage_changed" || m.type === "harvest") return <line key={i} x1={px} x2={px} y1={T} y2={H - B} stroke="var(--ink)" strokeOpacity="0.4" strokeDasharray="3 3" />;
          if (m.type === "fault") return <path key={i} d={`M${px - 3},${T + 4} l6,6 m0,-6 l-6,6`} stroke="var(--risk)" strokeWidth="1.6" />;
          return null;
        })}
        {hp && (<g><line x1={g.x(hp.ts)} x2={g.x(hp.ts)} y1={T} y2={H - B} stroke="var(--ink)" strokeOpacity="0.3" /><circle cx={g.x(hp.ts)} cy={g.y(hp.core!)} r="4" className="fill-ink" /></g>)}
      </svg>
      <figcaption className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[12px] text-muted-foreground">
        {hp ? <span className="text-ink">{fmt(hp.ts)} {new Date(hp.ts).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })} · core {hp.core!.toFixed(1)} °C{hp.amb !== null ? ` · ambient ${hp.amb.toFixed(1)} °C` : ""}</span> : <>
          <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-5 bg-ink" />core (measured)</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-px w-5 bg-ink-muted" />ambient</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2 bg-ink rounded-full" />stir</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2 rotate-45 bg-good" />correction</span>
          {g.est && <span className="inline-flex items-center gap-1.5"><svg width="20" height="4"><line x1="0" x2="20" y1="2" y2="2" className="est-line" strokeWidth="2" /></svg>estimate</span>}
        </>}
      </figcaption>
    </figure>
  );
}
