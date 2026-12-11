"use client";

import Link from "next/link";
import { StoryPanel } from "./StoryPanel";
import { DataTag } from "@/components/kit";
import { useLive, type FleetData } from "@/lib/ui/live";
import { phaseByKey } from "@/lib/phases";

type Impact = { passports: number; societies: { processed_kg: number }[]; co2e: { low: number; high: number } };
export function LandingHero() {
  const { data: f, stale } = useLive<FleetData>("/api/data/fleet", 20000);
  const { data: im } = useLive<Impact>("/api/data/impact", 60000);
  const { data: bt } = useLive<{ events: unknown[]; batch: { head_seq: number } }>("/api/data/batch/PWI-A-0042", 30000);
  const lead = f?.units.find((u) => u.code === "PWI-A");
  const live = f?.units.filter((u) => u.status !== "offline").length ?? 0;
  const proc = im ? im.societies.reduce((a, s) => a + s.processed_kg, 0) : null;
  const facts = [
    { h: "Senses", p: lead?.t_core != null ? `${lead.code} core ${lead.t_core.toFixed(1)} °C, ${phaseByKey(lead.phase).label.toLowerCase()}, moisture ${lead.moisture?.toFixed(0)} %. ${live} of ${f?.units.length ?? 6} units reporting.` : "Temperature, moisture and weight every minute, signed by the unit.", href: "/live", tag: <DataTag kind="sim" /> },
    { h: "Corrects", p: f ? (f.totals.corrections_today > 0 ? `${f.totals.improved_today} of ${f.totals.corrections_today} corrections improved moisture on re-check this week. ${f.totals.open_alerts} open alerts.` : `Moisture maths, a person's approval, a re-check. ${f.totals.open_alerts} open alerts to look at.`) : "Moisture maths, a person's approval, a re-check.", href: "/correct", tag: <DataTag at={f?.as_of} stale={stale} /> },
    { h: "Estimates", p: "Ready in a range of days, with the reasons, never a single number.", href: "/b/PWI-A-0042", tag: <DataTag kind="estimate" /> },
    { h: "Proves", p: im ? `${im.passports} batch passports${proc ? `, ${proc.toFixed(0)} kg of wet waste weighed` : ""}. Each one verifiable in your browser.` : "Every batch gets a passport anyone can verify.", href: "/proofs", tag: null },
  ];
  return (
    <section id="how" className="relative border-b border-hairline">
      <div className="mx-auto w-full max-w-[1200px] px-5 pb-16 pt-16 md:px-10 md:pb-24 md:pt-24">
        <div className="mx-auto max-w-[900px] text-center">
          <p className="font-mono text-[14px] text-muted-ink">How it works · ten seconds</p>
          <h2 className="h-lg mt-4 text-balance">Sense. Correct. Estimate. Prove.</h2>
          <p className="lead mx-auto mt-5 max-w-[46ch]">The whole loop in four steps. Click a step, or let it play.</p>
        </div>
        <div className="mt-12 md:mt-14"><StoryPanel live={{ core: lead?.t_core ?? undefined, events: bt?.batch.head_seq }} /></div>
        <ul className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map((x) => (
            <li key={x.h}><Link href={x.href} className="group block border-t-2 border-ink pt-4">
              <span className="flex items-center justify-between text-[19px] font-medium">{x.h}<span className="text-[13px] font-normal">{x.tag}</span></span>
              <span className="mt-2 block text-[16px] leading-[1.55] text-muted-ink transition-colors group-hover:text-ink">{x.p}</span>
            </Link></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
