import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { PageHeader, Section } from "@/components/kit";
import { RoleCards } from "./RoleCards";

export const metadata: Metadata = { title: "Try a role" };

export default function LoginPage() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <PageHeader eyebrow="Demo sign-in" title="Pick who you are.">
          Four roles, four different views. The server checks your role on every action, so an operator cannot do what a society admin can. These people are fictional and labelled demo data.
        </PageHeader>
        <Section><RoleCards /></Section>
      </main>
      <SiteFooter />
    </>
  );
}
