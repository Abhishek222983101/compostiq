import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/kit";
import { DrillClient } from "@/components/drill/DrillClient";
export const metadata: Metadata = { title: "Safety drill" };
export default function DrillPage() {
  return (
    <>
      <PageHeader eyebrow="Drill" title="Someone opens the lid mid-stir.">A labelled safety drill. Each step shows what was tried, what the unit did, and the proof. The server can only ask; the unit decides.</PageHeader>
      <Section><DrillClient /></Section>
    </>
  );
}
