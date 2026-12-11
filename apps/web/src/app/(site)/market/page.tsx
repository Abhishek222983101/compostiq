import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/kit";
import { MarketClient } from "@/components/market/MarketClient";
export const metadata: Metadata = { title: "Market" };
export default function MarketPage() {
  return (
    <>
      <PageHeader eyebrow="Market" title="Finished compost, with its proof attached.">Every listing shows its grade, the evidence behind the grade, and a passport you can verify before you buy. Prices are indicative until real quotes are collected.</PageHeader>
      <Section><MarketClient /></Section>
    </>
  );
}
