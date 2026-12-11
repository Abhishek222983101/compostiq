import { Suspense } from "react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { TourBar } from "@/components/guide/TourBar";
import { PageGuide } from "@/components/guide/PageGuide";

/* Every product page shares one header and one footer. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<div className="h-16" />}><SiteHeader /></Suspense>
      <main id="main">{children}</main>
      <SiteFooter />
      <Suspense fallback={null}><PageGuide /><TourBar /></Suspense>
    </>
  );
}
