import type { Metadata } from "next";
import { PageHeader, Section, Panel, DataTag, ProofChip, CodeBlock } from "@/components/kit";
import { DEFAULT_PARAMS, MODEL_VERSION } from "@ciq/engine";

export const metadata: Metadata = { title: "Model card" };
const GH = "https://github.com/Abhishek222983101/compostiq/blob/main";
export default function Model() {
  const P = DEFAULT_PARAMS;
  return (
    <>
      <PageHeader eyebrow="Model card" title="How the estimate is made, and how far to trust it.">{MODEL_VERSION}: a grey-box compost-kinetics model. It is a first version fitted on simulated batches only, and this page says so before anything else.</PageHeader>
      <Section>
        <div className="rounded-lg border-2 border-warn bg-warn-soft p-5"><p className="text-[16px] leading-7"><b>Simulated data only.</b> No real batch has been measured against it yet. Until real batches and a germination test exist, read every estimate as a range with a wide error, never as a promise. Harvest always needs a person and a passed inspection.</p></div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Panel title="Inputs"><ul className="space-y-2 text-[15.5px] leading-6"><li>Hourly median core and ambient temperature</li><li>Hourly median moisture</li><li>Start mass and current mass (load cell)</li><li>Phase from the phase detector (3 h agreement)</li></ul></Panel>
          <Panel title="Method"><ol className="space-y-2 text-[15.5px] leading-6"><li>1. Effective days = Σ f(T) · f(moisture) / 24, with f(T) = 1.066<sup>T−20</sup> − 1.21<sup>T−60</sup> (Haug form).</li><li>2. Progress = 1 − exp(−k₂₀ · effective days).</li><li>3. Mass loss nudges k₂₀ by at most ×0.84 to ×1.18.</li><li>4. Forecast: core decays toward ambient with a phase-specific time constant.</li><li>5. Days to ready: first day progress reaches {P.ready_progress * 100} %, at k₂₀ × {P.spread.slow}, × 1, × {P.spread.fast} for the range.</li></ol></Panel>
        </div>
        <Panel className="mt-6" title="Constants" right={<DataTag kind="estimate" />} pad={false}><table className="w-full text-left text-[14.5px]"><thead className="bg-surface-2 font-mono text-[12px] text-muted-foreground"><tr><th className="px-4 py-2.5">Constant</th><th>Value</th><th className="px-4">Status</th></tr></thead><tbody className="divide-y divide-hairline">{[["k₂₀ (per day)", String(P.k20_per_day), "initial, refit on simulated batches"], ["Ready at progress", String(P.ready_progress), "assumed"], ["Spread fast / slow", `×${P.spread.fast} / ×${P.spread.slow}`, "assumed"], ["Max mass loss", String(P.loss_max), "assumed (compost typically loses 40 to 50 %)"], ["Haug 1.066 and 1.21", "1.066, 1.21", "to verify against the handbook"], ["Moisture factor", "1 inside 45 to 65 %", "simplified"]].map(([k, v, s]) => <tr key={k}><td className="px-4 py-3">{k}</td><td className="font-mono">{v}</td><td className="px-4 text-muted-foreground">{s}</td></tr>)}</tbody></table></Panel>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Panel title="What it will not do"><ul className="space-y-2 text-[15.5px] leading-6"><li>It never shows a single percentage as a measurement.</li><li>It never says a batch is pathogen-free unless 55 °C held for 3 days in one run.</li><li>It does not certify compost. A lab report is the only route to a quality grade of A.</li></ul></Panel>
          <Panel title="How it will be validated"><ul className="space-y-2 text-[15.5px] leading-6"><li>Real batches from the unit, each with a germination test at the end.</li><li>Conformal prediction intervals once there are enough batches.</li><li>A survival model (time until ready) when the data supports it.</li></ul></Panel>
        </div>
        <div className="mt-6"><CodeBlock title="honesty test (packages/engine/tests/rules.test.ts)" code={"every estimate: kind === 'estimate', model_version set, reasons ≥ 3, progress.low ≤ mid ≤ high, days.low ≤ high"} /></div>
        <p className="mt-6 flex flex-wrap gap-2"><ProofChip href={`${GH}/packages/engine/src/maturity.ts`} label="maturity.ts" /><ProofChip href={`${GH}/ml/README.md`} label="Offline fit (Python)" /><ProofChip href="/b/PWI-A-0042" label="A live estimate" /></p>
      </Section>
    </>
  );
}
