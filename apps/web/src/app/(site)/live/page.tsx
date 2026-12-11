import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Section, LinkButton } from "@/components/kit";
import { LiveClient } from "@/components/live/LiveClient";

export const metadata: Metadata = { title: "Live fleet" };
export default function LivePage() {
  return (
    <>
      <PageHeader eyebrow="Live · two societies · signed readings" title="Two societies composting, right now." actions={<><LinkButton href="/units/PWI-A">Open a unit</LinkButton><LinkButton href="/fleet" variant="secondary">Open the fleet console</LinkButton></>}>
        Ember is a real unit. Grey is simulated, and always labelled. Every reading below was signed by the unit that took it, then checked by the server.
      </PageHeader>
      <Section><LiveClient /></Section>
      <p className="sr-only"><Link href="/">Home</Link></p>
    </>
  );
}
