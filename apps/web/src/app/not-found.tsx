import Link from "next/link";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { LinkButton } from "@/components/kit";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 border-x border-hairline px-5 py-24 md:px-10 md:py-32">
        <p className="font-mono text-[13px] text-muted-foreground">404</p>
        <h1 className="font-display mt-3 max-w-[16ch] text-[44px] leading-[1] md:text-[72px]">There is no page here.</h1>
        <p className="mt-4 max-w-[48ch] text-[16px] leading-7 text-muted-foreground">The link may be old. Everything that exists is one click from the front page.</p>
        <div className="mt-8 flex flex-wrap gap-3"><LinkButton href="/">Back to the front page</LinkButton><LinkButton href="/docs" variant="secondary">Read the docs</LinkButton></div>
        <p className="mt-10 text-[14px] text-muted-foreground">Or try <Link href="/check" className="text-signal underline underline-offset-4">a free check</Link>, <Link href="/proofs" className="text-signal underline underline-offset-4">the proofs</Link> or <Link href="/status" className="text-signal underline underline-offset-4">live status</Link>.</p>
      </main>
      <SiteFooter />
    </>
  );
}
