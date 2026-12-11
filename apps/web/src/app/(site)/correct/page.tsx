import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, Section } from "@/components/kit";
import { CorrectClient } from "@/components/correct/CorrectClient";
export const metadata: Metadata = { title: "Moisture correction" };
export default function CorrectPage() {
  return (
    <>
      <PageHeader eyebrow="Correct" title="Too dry? The bin asks. A person says yes.">The unit measures, the engine does the maths, the operator approves on a phone, the unit sprays within its limits and checks again ten minutes later.</PageHeader>
      <Section><Suspense><CorrectClient /></Suspense></Section>
    </>
  );
}
