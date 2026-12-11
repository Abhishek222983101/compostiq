import type { Estimate } from "@ciq/engine";
import { describeDays } from "@ciq/engine";
import { DataTag } from "@/components/kit";
import { cn } from "@/lib/utils";

/** Estimates are never solid and never a single number: dashed slate border, the Estimate tag, a range, reasons, the model version. */
export function EstimateCard({ est, className }: { est?: Estimate | null; className?: string }) {
  if (!est) return <div className={cn("rounded-lg border border-dashed border-estimate p-5 text-[15px] text-muted-foreground", className)}>No estimate yet. It needs a few hours of readings.</div>;
  return (
    <div className={cn("rounded-lg border border-dashed border-estimate bg-estimate-soft p-5", className)}>
      <div className="flex items-center justify-between"><DataTag kind="estimate" /><span className="font-mono text-[11.5px] text-muted-foreground">{est.model_version}</span></div>
      <p className="mt-3 font-mono text-[13px] text-muted-foreground">Ready for inspection in</p>
      <p className="font-display text-[48px] leading-[1.02] text-estimate">{describeDays(est.days_to_ready)}</p>
      <p className="mt-1 font-mono text-[12.5px] text-muted-foreground">compost progress {(est.progress.low * 100).toFixed(0)} to {(est.progress.high * 100).toFixed(0)} % · best guess {(est.progress.mid * 100).toFixed(0)} %</p>
      <ul className="mt-4 space-y-2.5 text-[14.5px] leading-6">{est.reasons.map((r) => <li key={r} className="flex gap-2.5"><span className="mt-2.5 h-px w-2.5 shrink-0 bg-estimate" aria-hidden />{r}</li>)}</ul>
      <p className="mt-4 border-t border-dashed border-estimate/40 pt-3 text-[13.5px] text-muted-foreground">An estimate is not a measurement. Harvest still needs a person and a passed inspection.</p>
    </div>
  );
}
