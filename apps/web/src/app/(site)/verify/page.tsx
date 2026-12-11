import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, Section } from "@/components/kit";
import { VerifyBox } from "./VerifyBox";
export const metadata: Metadata = { title: "Verify a passport" };
export default function VerifyPage() {
  return (
    <>
      <PageHeader eyebrow="Verify" title="Verify a CompostIQ passport in your browser.">Type a batch code, or paste a passport&apos;s JSON. The hashes are recomputed here, by the same code the server uses, so you do not have to trust us.</PageHeader>
      <Section><Suspense><VerifyBox /></Suspense></Section>
    </>
  );
}
