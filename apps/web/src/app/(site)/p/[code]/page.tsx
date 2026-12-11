import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader, Section } from "@/components/kit";
import { PassportView } from "@/components/passport/PassportView";
import { BATCH_RE } from "@/lib/server/guard";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> { return { title: `Passport ${(await params).code}`, description: "A batch passport you can verify in your browser." }; }
export default async function Passport({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!BATCH_RE.test(code)) notFound();
  return (
    <>
      <PageHeader eyebrow="Passport" title="Can I trust this bag?">The whole history of one batch, chained event to event. Press Verify and your browser checks every link.</PageHeader>
      <Section><PassportView code={code} /></Section>
    </>
  );
}
