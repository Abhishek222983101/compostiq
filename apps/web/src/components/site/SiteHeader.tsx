"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, ChevronDown, Compass, Menu } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { Mark } from "./Mark";
import { UnitChip } from "./UnitChip";
import { RolePill } from "./RolePill";
import { MORE_NAV, HOW_NAV as SPONSOR_NAV, TOP_NAV, TOUR_HREF } from "./headerNav";

/** Hover + click + keyboard dropdown. Escape closes, focus leaving closes, Arrow keys move between items. */
function Dropdown({ label, active, width, children, align = "left" }: { label: string; active: boolean; width: number; children: ReactNode; align?: "left" | "right" }) {
  const path = usePathname();
  // Open state is tied to the path it was opened on, so navigating closes it without an effect.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === path;
  const setOpen = (v: boolean | ((o: boolean) => boolean)) => setOpenAt((cur) => ((typeof v === "function" ? v(cur === path) : v) ? path : null));
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const away = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpenAt(null); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, []);
  const enter = () => { clearTimeout(timer.current); setOpen(true); };
  const leave = () => { timer.current = setTimeout(() => setOpen(false), 140); };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { setOpen(false); (ref.current?.querySelector("button") as HTMLElement | null)?.focus(); }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const items = Array.from(ref.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? []);
      if (!items.length) return;
      e.preventDefault();
      const i = items.indexOf(document.activeElement as HTMLElement);
      items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
    }
  };
  return (
    <div ref={ref} className="relative" onMouseEnter={enter} onMouseLeave={leave} onKeyDown={key}
      onBlur={(e) => { if (!ref.current?.contains(e.relatedTarget as Node)) setOpen(false); }}>
      <button type="button" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((v) => !v)}
        className={cn("group relative inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1.5 transition-colors duration-150 hover:bg-surface-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand", active || open ? "text-ink" : "")}>
        {label}
        <ChevronDown className={cn("size-3.5 transition-transform duration-200", open && "rotate-180")} strokeWidth={1.75} aria-hidden />
        {active && <span className="absolute inset-x-2.5 -bottom-[13px] h-px bg-brand" aria-hidden />}
      </button>
      {open && (
        <div role="menu" style={{ width }} className={cn("fade-up absolute top-[calc(100%+12px)] z-50 rounded-lg border border-hairline-strong bg-surface p-1.5 shadow-[0_12px_32px_rgb(9_9_11/0.10)]", align === "right" ? "right-0" : "left-0")}>
          {children}
        </div>
      )}
    </div>
  );
}

const itemCls = "block rounded-md px-3 py-2.5 transition-colors hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none";

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const path = usePathname();
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const active = (h: string) => path === h || path.startsWith(h + "/");
  const sponsorsActive = SPONSOR_NAV.some((s) => active(s.href));
  const moreActive = MORE_NAV.some((m) => active(m.href));
  const link = (l: { href: string; label: string }) => (
    <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined}
      className={cn("relative rounded-[3px] px-2.5 py-1.5 transition-colors duration-150 hover:bg-surface-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand", active(l.href) && "text-ink after:absolute after:inset-x-2.5 after:-bottom-[13px] after:h-px after:bg-brand")}>
      {l.label}
    </Link>
  );

  return (
    <header className={cn("sticky top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-300", scrolled ? "border-b border-hairline bg-bg/85 backdrop-blur-xl" : "border-b border-transparent")}>
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-3 px-4 md:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 text-[17px] font-semibold tracking-[-0.02em]" aria-label="CompostIQ home">
          <Mark className="size-[24px] text-brand" />
          CompostIQ
        </Link>
        <nav className="hidden items-center gap-0.5 text-[14px] text-muted-ink lg:flex" aria-label="Main">
          {link(TOP_NAV[0])}
          <Dropdown label="How it works" active={sponsorsActive} width={340}>
            {SPONSOR_NAV.map((s) => (
              <Link key={s.href} href={s.href} role="menuitem" className={cn(itemCls, "flex items-start gap-3")}>
                <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-[4px] border border-hairline-strong bg-surface-2 text-brand"><s.icon className="size-4" strokeWidth={1.75} aria-hidden /></span>
                <span><span className="block text-[14px] text-ink">{s.label}</span><span className="block text-[12.5px] leading-5 text-muted-foreground">{s.hint}</span></span>
              </Link>
            ))}
          </Dropdown>
          {TOP_NAV.slice(1).map(link)}
          <Dropdown label="More" active={moreActive} width={300} align="right">
            {MORE_NAV.map((m) => (
              <Link key={m.href} href={m.href} role="menuitem" className={itemCls}>
                <span className="block text-[14px] text-ink">{m.label}</span>
                <span className="block text-[12.5px] text-muted-foreground">{m.hint}</span>
              </Link>
            ))}
          </Dropdown>
        </nav>
        <div className="flex items-center gap-2">
          <UnitChip className="hidden sm:inline-flex" />
          <RolePill />
          <Link href={TOUR_HREF} className="hidden h-10 items-center gap-1.5 whitespace-nowrap rounded-[3px] bg-brand px-4 text-[14px] font-medium text-brand-ink transition-[background-color,transform] duration-150 hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.98] md:inline-flex">
            <Compass className="size-4" strokeWidth={1.75} aria-hidden /> Start the judge tour <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
          </Link>
          <Sheet>
            <SheetTrigger className="inline-flex size-11 items-center justify-center rounded-[3px] text-ink hover:bg-surface-2 lg:hidden" aria-label="Open menu">
              <Menu className="size-5" strokeWidth={1.75} />
            </SheetTrigger>
            <SheetContent side="right" showCloseButton className="w-[90vw] max-w-[380px] gap-0 border-l border-hairline bg-background p-0 text-foreground">
              <SheetHeader className="flex-row items-center justify-between gap-2 border-b border-hairline px-5 py-4">
                <SheetTitle className="flex items-center gap-2 text-[17px] font-medium text-foreground"><Mark className="size-5" /> CompostIQ</SheetTitle>
              </SheetHeader>
              <nav className="flex-1 overflow-y-auto px-2 pb-4" aria-label="Mobile">
                <SheetClose nativeButton={false} render={<Link href={TOUR_HREF} />} className="mx-1 mt-3 flex items-center justify-between rounded-[3px] bg-brand px-4 py-3.5 text-[16px] font-medium text-brand-ink">
                  <span className="inline-flex items-center gap-2"><Compass className="size-4" aria-hidden /> Start the judge tour</span><ArrowRight className="size-4" aria-hidden />
                </SheetClose>
                <p className="mt-5 px-3 font-mono text-[11.5px] text-muted-foreground">Live now</p>
                <SheetClose nativeButton={false} render={<Link href="/live" />} className={cn("flex items-center justify-between border-b border-hairline px-3 py-3.5 text-[19px] transition-colors hover:bg-surface-2", active("/live") && "text-brand")}>
                  Live fleet<ArrowRight className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden />
                </SheetClose>
                <p className="mt-5 px-3 font-mono text-[11.5px] text-muted-foreground">How it works</p>
                <ul>
                  {SPONSOR_NAV.map((s) => (
                    <li key={s.href}>
                      <SheetClose nativeButton={false} render={<Link href={s.href} />} className={cn("flex items-start gap-3 border-b border-hairline px-3 py-3 transition-colors hover:bg-surface-2", active(s.href) && "text-brand")}>
                        <s.icon className="mt-1 size-5 shrink-0 text-brand" strokeWidth={1.5} aria-hidden />
                        <span><span className="block text-[17px]">{s.label}</span><span className="block text-[13px] text-muted-foreground">{s.hint}</span></span>
                      </SheetClose>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 px-3 font-mono text-[11.5px] text-muted-foreground">Explore</p>
                <ul>
                  {TOP_NAV.slice(1).map((l) => (
                    <li key={l.href}>
                      <SheetClose nativeButton={false} render={<Link href={l.href} />} className={cn("flex items-center justify-between border-b border-hairline px-3 py-3.5 text-[19px] transition-colors hover:bg-surface-2", active(l.href) && "text-brand")}>
                        {l.label}<ArrowRight className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden />
                      </SheetClose>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 px-3 font-mono text-[11.5px] text-muted-foreground">More</p>
                <ul className="mt-1">
                  {MORE_NAV.map((l) => (
                    <li key={l.href}>
                      <SheetClose nativeButton={false} render={<Link href={l.href} />} className="flex items-baseline justify-between gap-3 px-3 py-3 text-[16px] transition-colors hover:bg-surface-2">
                        {l.label}<span className="truncate text-[12.5px] text-muted-foreground">{l.hint}</span>
                      </SheetClose>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="border-t border-hairline p-4"><div className="flex justify-center"><UnitChip /></div></div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
