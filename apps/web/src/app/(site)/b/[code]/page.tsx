import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader, Section } from "@/components/kit";
import { BatchClient } from "@/components/batch/BatchClient";
import { BATCH_RE } from "@/lib/server/guard";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> { return { title: `Batch ${(await params).code}` }; }
export default async function BatchPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!BATCH_RE.test(code)) notFound();
  return (
    <>
      <PageHeader eyebrow="Batch" title={`${code}: where it is and why.`}>One phase, read from real temperature. The estimate is a range with its reasons. Every stage move is an event in the batch&apos;s passport.</PageHeader>
      <Section><BatchClient code={code} /></Section>
    </>
  );
}
