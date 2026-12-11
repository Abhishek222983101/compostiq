import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/kit";
import { ProofsClient } from "@/components/pages/ProofsClient";
import { PROOFS, type Proof } from "@/content/proofs";
import { sql } from "@/lib/server/db";

export const metadata: Metadata = { title: "Proofs" };
export const dynamic = "force-dynamic";
export default async function Proofs() {
  let real = 0;
  try { const [r] = (await sql()`select count(*)::int n from readings r join units u on u.code = r.unit where u.kind = 'real' and r.ts > now() - interval '3 days'`) as { n: number }[]; real = r?.n ?? 0; } catch { /* keep the honest default */ }
  const rows: Proof[] = PROOFS.map((p) => (p.id === "D1" && real > 100 ? { ...p, status: "proven" as const, note: `${real} real readings in the last 3 days.` } : p));
  return (
    <>
      <PageHeader eyebrow="Proofs" title="Every problem-statement line opens to something real.">One row per demand in PS02, with the honest state of each today. Gaps are labelled, not hidden.</PageHeader>
      <Section><ProofsClient rows={rows} /></Section>
    </>
  );
}
