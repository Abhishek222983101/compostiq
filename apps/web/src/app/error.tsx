"use client";
import { btn } from "@/components/kit";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 border-x border-hairline px-5 py-24 md:px-10 md:py-32">
      <p className="font-mono text-[13px] text-muted-foreground">Something broke</p>
      <h1 className="font-display mt-3 max-w-[18ch] text-[44px] leading-[1] md:text-[72px]">This page did not load.</h1>
      <p className="mt-4 max-w-[48ch] text-[16px] leading-7 text-muted-foreground">Nothing was changed on-chain. Try again; if it keeps failing, the live status page shows what is down.{error.digest ? ` Reference ${error.digest}.` : ""}</p>
      <div className="mt-8 flex flex-wrap gap-3"><button onClick={reset} className={btn.primary}>Try again</button><a href="/status" className={btn.secondary}>Live status</a></div>
    </main>
  );
}
