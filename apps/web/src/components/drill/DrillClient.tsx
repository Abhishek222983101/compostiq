"use client";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Loader2, RotateCcw, X } from "lucide-react";
import { Panel, ProofChip, DataTag } from "@/components/kit";
import { useLive, ago } from "@/lib/ui/live";
import { useMe } from "@/lib/ui/session";
import { post } from "@/lib/ui/api";
import { cn } from "@/lib/utils";

type Step = { n: number; title: string; tried: string; result: string; pass: boolean; proof: string; vector?: string };
const PLAN = [
  "Lid opens during a stir", "Someone asks for a 5 L spray", "The water tank is empty", "The temperature probe is unplugged", "Wi-Fi drops, readings arrive out of order", "Power is cut, then restored",
];

export function DrillClient() {
  const { data, refresh } = useLive<{ last: { steps: Step[]; created_at: string } | null }>("/api/drill/run", 60000);
  const { can } = useMe();
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [running, setRunning] = useState(false);
  const [shown, setShown] = useState(0);
  const cur = steps ?? data?.last?.steps ?? null;
  async function run() {
    setRunning(true); setSteps(null); setShown(0);
    const r = await post<{ steps: Step[] }>("/api/drill/run");
    if (r.ok) { setSteps(r.data.steps); for (let i = 1; i <= 6; i++) { await new Promise((res) => setTimeout(res, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 280)); setShown(i); } toast.success("Drill finished. Nothing here touched a real batch."); refresh(); }
    setRunning(false);
  }
  const visible = steps ? shown : cur ? 6 : 0;
  const passed = cur?.slice(0, visible).filter((s) => s.pass).length ?? 0;
  return (
    <>
      <div className="rounded-lg border-2 border-warn bg-warn-soft p-4 md:p-5"><p className="flex flex-wrap items-center gap-x-4 gap-y-1"><span className="font-mono text-[26px] font-semibold tracking-[0.3em] text-warn">DRILL</span><span className="text-[15px]">These runs use the same safety table the firmware uses and the same signed ingest, on a separate drill unit. Nothing here is mixed into a real batch or its passport.</span></p></div>
      <Panel className="mt-6" title={<span>Safety drill, step by step</span>} right={<span className="flex items-center gap-3">{cur && <span className="font-mono text-[12px] text-muted-foreground">{steps ? "just now" : ago(data?.last?.created_at)}</span>}<button onClick={run} disabled={running || !can("operator", "society_admin", "platform_admin")} className="inline-flex h-10 items-center gap-2 rounded-md bg-brand px-4 text-[14.5px] font-medium text-brand-ink hover:bg-brand-hover disabled:opacity-50">{running ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RotateCcw className="size-4" aria-hidden />}{cur ? "Run it again" : "Run the drill"}</button></span>}>
        {!can("operator", "society_admin", "platform_admin") && <p className="mb-4 text-[14.5px] text-muted-foreground"><Link href="/login" className="text-signal underline underline-offset-4">Sign in as the operator</Link> to run it. You can read the last result without signing in.</p>}
        <ol className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {PLAN.map((t, i) => { const s = cur?.[i]; const on = i < visible && s; return (
            <li key={t} className={cn("rounded-lg border p-4 transition-colors", !on ? "border-hairline bg-surface" : s!.pass ? "border-good/40 bg-good-soft" : "border-risk/40 bg-risk-soft")}>
              <p className="flex items-start justify-between gap-2 text-[16px] font-medium"><span>{i + 1}. {t}</span>{on ? s!.pass ? <Check className="size-5 shrink-0 text-good" aria-label="passed" /> : <X className="size-5 shrink-0 text-risk" aria-label="failed" /> : running && i === visible ? <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden /> : null}</p>
              <p className="mt-2 font-mono text-[12.5px] text-muted-foreground">{on ? s!.tried : "waiting"}</p>
              {on && <p className="mt-2 text-[14.5px] leading-6">{s!.result}</p>}
            </li>); })}
        </ol>
        {cur && visible === 6 && <p className="mt-4 font-mono text-[13px]">{passed} of 6 steps passed.</p>}
      </Panel>
      <Panel className="mt-6" title="What each step proves" pad={false}>
        {!cur ? <p className="p-5 text-[15px] text-muted-foreground">Run the drill to see each step&apos;s proof.</p> : <ul className="divide-y divide-hairline">{cur.map((s) => <li key={s.n} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"><div><p className="text-[15.5px]"><span className="font-mono text-[13px] text-muted-foreground">{s.n}</span> {s.title}</p><p className="font-mono text-[12.5px] text-muted-foreground">{s.proof}</p></div><span className="flex items-center gap-2">{s.vector && <span className="rounded-sm border border-hairline-strong px-1.5 font-mono text-[11.5px]">{s.vector}</span>}<DataTag kind="drill" /></span></li>)}</ul>}
      </Panel>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Panel title="On the real unit"><p className="text-[15.5px] leading-7 text-muted-foreground">The same six vectors run in the firmware&apos;s native tests, and again on the bench with the interlock sheet. The filmed bench run will be linked here. Until the hardware is on the table this page says so rather than showing a stand-in as proof.</p><p className="mt-3 flex flex-wrap gap-2"><DataTag kind="future" /><ProofChip href="https://github.com/Abhishek222983101/compostiq/tree/main/firmware" label="Firmware tests" /></p></Panel>
        <Panel title="Break a simulated unit yourself"><p className="text-[15.5px] leading-7 text-muted-foreground">Unplug its probe, make it dry, or take it offline, and watch the alert, the suggested action and the correction loop react.</p><p className="mt-3"><Link href="/units/PWI-B" className="inline-flex h-11 items-center rounded-md border border-hairline-strong px-5 text-[15px] hover:border-ink/40">Open PWI-B</Link></p></Panel>
      </div>
    </>
  );
}
