"use client";

import { useMemo } from "react";
import { BellRing, DoorClosed, Droplets, QrCode, RefreshCcw, Scale, SprayCan, Thermometer, UserRound } from "lucide-react";
import RevopsPipelineHero, { type PartnerLogo, type PipelineNode, type QueryPreset } from "./pipeline-hero";
import { phaseByKey } from "@/lib/phases";
import { useLive, type FleetData } from "@/lib/ui/live";

/* The hero shell, wires and motion are the 21st.dev "RevOps Pipeline Hero" (wrapcoders). Node ids are fixed by its path layout;
   every name, icon and line below is CompostIQ's. The centre card is built from the live fleet and the featured batch. */
const ic = "size-[18px] text-foreground";
const sw = 1.6;

const SOURCES: PipelineNode[] = [
  { id: "salesforce", name: "Core temperature", role: "source", status: "DS18B20 probe", category: "Sense", icon: <Thermometer className={ic} strokeWidth={sw} /> },
  { id: "intercom", name: "Moisture", role: "source", status: "Capacitive sensor", category: "Sense", icon: <Droplets className={ic} strokeWidth={sw} /> },
  { id: "segment", name: "Weight", role: "source", status: "Load cell + HX711", category: "Sense", icon: <Scale className={ic} strokeWidth={sw} /> },
  { id: "mailchimp", name: "Lid and tank", role: "source", status: "Reed switch, float", category: "Safety", icon: <DoorClosed className={ic} strokeWidth={sw} /> },
  { id: "snowflake", name: "Operator", role: "source", status: "Approves on a phone", category: "Human", icon: <UserRound className={ic} strokeWidth={sw} /> },
];
const DESTS: PipelineNode[] = [
  { id: "slack", name: "Stir", role: "destination", status: "On schedule, interlocked", category: "Act", icon: <RefreshCcw className={ic} strokeWidth={sw} /> },
  { id: "linkedin", name: "Spray", role: "destination", status: "Capped, re-checked", category: "Act", icon: <SprayCan className={ic} strokeWidth={sw} /> },
  { id: "hubspot", name: "Alert", role: "destination", status: "With a suggested action", category: "Tell", icon: <BellRing className={ic} strokeWidth={sw} /> },
  { id: "salesforce-dest", name: "Passport", role: "destination", status: "QR on the bag", category: "Prove", icon: <QrCode className={ic} strokeWidth={sw} /> },
];
const dot = (tone: "ok" | "warn" | "risk" | "info") => {
  const c = { ok: "bg-[var(--good)]", warn: "bg-[var(--warn)]", risk: "bg-[var(--risk)]", info: "bg-[var(--estimate)]" }[tone];
  return <span className="flex size-4 items-center justify-center"><span className={`size-2 rounded-full ${c}`} /></span>;
};
const PARTNERS: PartnerLogo[] = ["ESP32", "Neon Postgres", "SHA-256 chain", "HMAC-SHA256", "SWM Rules 2026", "FCO 1985"].map((n) => ({ id: n, name: n, logo: <span className="text-[15px] font-semibold tracking-[-0.01em]">{n}</span> }));

type BatchResp = { batch: { code: string }; state: { phase?: string; core_c?: number; amb_c?: number; moisture_pct?: number; estimate?: { days_to_ready: { low: number; high: number } | null; reasons: string[] }; recommendation?: { kind: string; amount: number; unit: string; reason: string }; longest_ge55_h?: number }; events: unknown[] };

export function PipelineHero() {
  const { data: f } = useLive<FleetData>("/api/data/fleet", 20000);
  const { data: b } = useLive<BatchResp>("/api/data/batch/PWI-A-0042", 30000);
  const { data: p } = useLive<{ batch: { code: string; head_seq: number } }>("/api/p/PWI-A-0041", 60000);

  const presets: QueryPreset[] = useMemo(() => {
    const s = b?.state;
    const ph = phaseByKey(s?.phase);
    const e = s?.estimate;
    const ready: QueryPreset = {
      id: "ready",
      label: "Is the batch ready to harvest?",
      segments: [{ text: "Is " }, { text: "batch PWI-A-0042", bold: true }, { text: " ready to harvest?" }],
      activeSourceIds: ["salesforce", "intercom", "segment"],
      activeDestinationIds: ["hubspot", "salesforce-dest"],
      contacts: s
        ? [
            { id: "r1", name: `Core ${s.core_c?.toFixed(1)} °C · ${ph.label}`, company: "", lastSeen: "", avatar: dot("warn") },
            { id: "r2", name: `Moisture ${s.moisture_pct?.toFixed(1)} % · ${s.moisture_pct! >= 50 && s.moisture_pct! <= 60 ? "in band" : "out of band"}`, company: "", lastSeen: "", avatar: dot(s.moisture_pct! >= 50 && s.moisture_pct! <= 60 ? "ok" : "warn") },
            { id: "r3", name: e?.days_to_ready ? `Estimate: ready in ${e.days_to_ready.low} to ${e.days_to_ready.high} days` : "Estimate: not enough data yet", company: "", lastSeen: "", avatar: dot("info") },
            { id: "r4", name: (s.longest_ge55_h ?? 0) >= 72 ? "Pathogen window met (55 °C for 3+ days)" : "Pathogen window not met", company: "", lastSeen: "", avatar: dot((s.longest_ge55_h ?? 0) >= 72 ? "ok" : "warn") },
            { id: "r5", name: "Harvest still needs a person and an inspection", company: "", lastSeen: "", avatar: dot("info"), dimmed: true },
          ]
        : [{ id: "r0", name: "Reading the unit…", company: "", lastSeen: "", avatar: dot("info") }],
    };
    const dry = f?.units.filter((u) => u.moisture !== null && u.moisture < 50).slice(0, 4) ?? [];
    const water: QueryPreset = {
      id: "water",
      label: "Which bins need water?",
      segments: [{ text: "Which bins are " }, { text: "too dry", bold: true }, { text: ", and by how much?" }],
      activeSourceIds: ["intercom", "segment", "snowflake"],
      activeDestinationIds: ["linkedin", "hubspot"],
      contacts: dry.length
        ? dry.map((u, i) => ({ id: `w${i}`, name: `${u.code}: ${u.moisture!.toFixed(1)} % · add water, then re-check`, company: "", lastSeen: "", avatar: dot("warn") }))
        : [{ id: "w0", name: "Every active bin is inside the 50 to 60 % band", company: "", lastSeen: "", avatar: dot("ok") }],
    };
    const trust: QueryPreset = {
      id: "trust",
      label: "Can I trust this bag?",
      segments: [{ text: "Can I " }, { text: "trust this bag", bold: true }, { text: " of compost?" }],
      activeSourceIds: ["salesforce", "snowflake"],
      activeDestinationIds: ["salesforce-dest", "slack"],
      contacts: [
        { id: "t1", name: p ? `PWI-A-0041: ${p.batch.head_seq} events, one chain` : "A full history behind every bag", company: "", lastSeen: "", avatar: dot("ok") },
        { id: "t2", name: "Every reading signed by the unit that took it", company: "", lastSeen: "", avatar: dot("ok") },
        { id: "t3", name: "Verify recomputes the chain in your browser", company: "", lastSeen: "", avatar: dot("ok") },
        { id: "t4", name: "Edit one event and the break shows where", company: "", lastSeen: "", avatar: dot("risk") },
      ],
    };
    return [ready, water, trust];
  }, [b, f, p]);

  return (
    <RevopsPipelineHero
      showNavbar={false}
      headline="Every kilo of wet waste, weighed, composted and proven."
      subtitle="CompostIQ is a smart compost unit and platform. It senses, corrects itself safely, estimates maturity honestly, and gives every batch a passport anyone can verify."
      ctaLabel="Start the judge tour"
      ctaHref="/live?tour=1"
      secondaryCtaLabel="Verify a passport"
      secondaryCtaHref="/p/PWI-A-0041"
      connectLabel="Sense"
      syncLabel="Act"
      sources={SOURCES}
      destinations={DESTS}
      presets={presets}
      defaultPresetId="ready"
      showPartnerStrip={false}
      backedByLabel="Built on"
      partners={PARTNERS}
      animatePulses
    />
  );
}
