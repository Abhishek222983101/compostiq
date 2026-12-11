import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader, Section } from "@/components/kit";
import { UnitClient } from "@/components/unit/UnitClient";
import { UNIT_RE } from "@/lib/server/guard";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> { return { title: `Unit ${(await params).code}` }; }
export default async function UnitPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!UNIT_RE.test(code)) notFound();
  return (
    <>
      <PageHeader eyebrow="Unit" title={`${code}: is it healthy right now?`}>Live readings with their age, open alerts with a suggested action, and every command with the unit&apos;s answer.</PageHeader>
      <Section><UnitClient code={code} /></Section>
    </>
  );
}
