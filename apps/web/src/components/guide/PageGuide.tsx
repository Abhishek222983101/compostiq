"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleHelp, ExternalLink } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { guideFor } from "@/content/guides";

/** Floating "How this page works" pill (bottom-right) plus the right-hand sheet. Content: content/guides.ts. */
export function PageGuide() {
  const path = usePathname();
  const g = guideFor(path);
  if (!g) return null;
  const ext = (h: string) => /^https?:/.test(h);
  return (
    <Sheet>
      <SheetTrigger className="fixed bottom-3 right-3 z-40 inline-flex h-10 items-center gap-2 rounded-full border border-hairline-strong bg-surface/95 px-3.5 text-[13px] text-ink shadow-[0_6px_20px_rgb(9_9_11/0.10)] backdrop-blur transition-[border-color,transform] hover:border-ink/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.98] md:bottom-5 md:right-5 [html[data-tour]_&]:bottom-[92px] md:[html[data-tour]_&]:bottom-[84px]">
        <CircleHelp className="size-4 text-brand" strokeWidth={1.75} aria-hidden /> How this page works
      </SheetTrigger>
      <SheetContent side="right" showCloseButton className="w-[92vw] max-w-[440px] gap-0 overflow-y-auto border-l border-hairline bg-background p-0 text-foreground">
        <SheetHeader className="border-b border-hairline px-5 py-5">
          <p className="font-mono text-[11.5px] text-muted-foreground">How this page works · {path}</p>
          <SheetTitle className="font-display text-[30px] font-normal leading-[1.05] text-foreground">{g.title}</SheetTitle>
          <SheetDescription className="text-[15px] leading-6 text-muted-foreground">{g.proves}</SheetDescription>
        </SheetHeader>
        <div className="space-y-6 px-5 py-5">
          <section>
            <h3 className="font-mono text-[11.5px] text-muted-foreground">Try it</h3>
            <ol className="mt-3 space-y-3">
              {g.steps.map((s, n) => (
                <li key={n} className="flex gap-3">
                  <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-hairline-strong font-mono text-[11.5px]">{n + 1}</span>
                  <p className="text-[14.5px] leading-6"><span className="font-medium">{s.click}</span><span className="text-muted-foreground"> → {s.see}</span></p>
                </li>
              ))}
            </ol>
          </section>
          <section>
            <h3 className="font-mono text-[11.5px] text-muted-foreground">Sponsor criteria this page covers</h3>
            <ul className="mt-2 space-y-1.5 text-[14px] leading-6">{g.criteria.map((c) => <li key={c} className="flex gap-2"><span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand" aria-hidden />{c}</li>)}</ul>
          </section>
          <section>
            <h3 className="font-mono text-[11.5px] text-muted-foreground">Proof</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {g.proofs.map((p) => ext(p.href)
                ? <a key={p.href} href={p.href} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-hairline-strong px-2.5 font-mono text-[12px] text-stamp hover:border-stamp">{p.label}<ExternalLink className="size-3" aria-hidden /></a>
                : <Link key={p.href} href={p.href} className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-hairline-strong px-2.5 font-mono text-[12px] text-stamp hover:border-stamp">{p.label}</Link>)}
            </div>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
