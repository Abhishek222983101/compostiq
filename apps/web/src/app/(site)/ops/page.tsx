import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/kit";
import { OpsClient } from "@/components/correct/OpsClient";
export const metadata: Metadata = { title: "Operator" };
export default function Ops() {
  return (
    <>
      <PageHeader eyebrow="Operator · phone first" title="Today's tasks.">One sentence, one big button, in your language. Most urgent first.</PageHeader>
      <Section><OpsClient /></Section>
    </>
  );
}
