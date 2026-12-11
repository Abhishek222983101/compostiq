import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Section, DataTag } from "@/components/kit";
import { listBatches } from "@/lib/server/repo";
import { PhaseGlyph } from "@/components/site/UnitChip";
import { phaseByKey } from "@/lib/phases";
import { stageLabel } from "@/components/app/types";
import { describeDays } from "@ciq/engine";

export const metadata: Metadata = { title: "Batches" };
export const dynamic = "force-dynamic";

export default async function Batches() {
  const rows = await listBatches();
  const open = rows.filter((b) => ["active", "curing", "ready"].includes(b.stage));
  const done = rows.filter((b) => !["active", "curing", "ready"].includes(b.stage));
  const card = (b: (typeof rows)[number]) => {
    const ph = phaseByKey(b.phase);
    return (
      <Link key={b.code} href={`/b/${b.code}`} className="group flex flex-col rounded-xl border border-hairline bg-surface p-5 transition-colors hover:border-ink/40">
        <div className="flex items-center justify-between"><span className="font-mono text-[15px] font-semibold">{b.code}</span><DataTag kind={b.unit_kind === "real" ? "live" : "sim"} /></div>
        <p className="mt-3 flex items-center gap-2 text-[19px]">{b.phase ? <><PhaseGlyph n={ph.n} />{ph.label}</> : stageLabel[b.stage]}</p>
        <p className="mt-1 font-mono text-[12.5px] text-muted-foreground">{stageLabel[b.stage]} · {b.society} · {b.source ?? "–"} · opened {new Date(b.opened_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}</p>
        <p className="mt-4 text-[15px] text-muted-foreground">{b.state?.estimate ? <span className="est-tag rounded-sm px-1.5 py-0.5 font-mono text-[12px]">Estimate: {describeDays(b.state.estimate.days_to_ready)}</span> : b.grade ? `Grade ${b.grade}, ${((b.final_mass_g ?? 0) / 1000).toFixed(1)} kg finished` : "–"}</p>
        <span className="mt-4 text-[14px] text-signal underline-offset-4 group-hover:underline">Open the batch</span>
      </Link>
    );
  };
  return (
    <>
      <PageHeader eyebrow="Batches" title="Every batch, from first intake to the sold bag.">Open batches show where they are and when they will be ready, as a range. Finished batches carry a passport.</PageHeader>
      <Section>
        <h2 className="font-display text-[34px]">Open</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{open.map(card)}</div>
        <h2 className="font-display mt-12 text-[34px]">Finished</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{done.map(card)}</div>
      </Section>
    </>
  );
}
