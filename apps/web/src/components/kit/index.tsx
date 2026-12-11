"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ArrowUpRight, Check, Copy, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ago, shortHash } from "@/lib/ui/live";
import { Frame, Eyebrow } from "@/components/landing/Frame";
import { GridPattern } from "@/components/ui/grid-pattern";

/* ---------- layout ---------- */

/** App-page section on the same hairline rails as the landing. */
export function Section({ id, children, tone, className }: { id?: string; children: ReactNode; tone?: "muted"; className?: string }) {
  return (
    <Frame id={id} tone={tone} inner={cn("py-10 md:py-14", className)}>
      {children}
    </Frame>
  );
}

/** Header block for every inner page: what it is, one line, and what to do next. */
export function PageHeader({ eyebrow, title, children, actions, className }: { eyebrow: string; title: string; children?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className="relative border-b border-hairline">
      <div className={cn("relative mx-auto w-full max-w-[1200px] overflow-hidden border-x border-hairline px-5 pb-10 pt-12 md:px-10 md:pb-14 md:pt-20", className)}>
        <GridPattern width={44} height={44} className="pointer-events-none absolute inset-0 size-full stroke-[var(--hairline)] [mask-image:radial-gradient(ellipse_at_top_left,white,transparent_70%)]" />
        <div className="relative">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="font-display max-w-[20ch] text-[40px] leading-[0.98] text-balance md:text-[64px]">{title}</h1>
          {children && <p className="mt-4 max-w-[58ch] text-[16px] leading-7 text-muted-foreground md:text-[18px]">{children}</p>}
          {actions && <div className="mt-7 flex flex-wrap items-center gap-3">{actions}</div>}
        </div>
      </div>
    </section>
  );
}

export function H2({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-6 md:mb-8">
      <h2 className="font-display text-[30px] leading-[1.02] text-balance md:text-[44px]">{children}</h2>
      {sub && <p className="mt-3 max-w-[58ch] text-[15px] leading-7 text-muted-foreground">{sub}</p>}
    </div>
  );
}

export function Panel({ title, right, children, className, tone, pad = true }: { title?: ReactNode; right?: ReactNode; children: ReactNode; className?: string; tone?: "tint" | "good" | "warn" | "risk"; pad?: boolean }) {
  const t = { tint: "bg-brand-soft", good: "bg-good-soft", warn: "bg-warn-soft", risk: "bg-risk-soft" }[tone ?? "tint"];
  return (
    <div className={cn("min-w-0 rounded-lg border border-hairline bg-surface", tone && t, className)}>
      {(title || right) && (
        <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3">
          <p className="text-[14px] font-medium">{title}</p>
          {right}
        </div>
      )}
      <div className={cn(pad && "p-4 md:p-5")}>{children}</div>
    </div>
  );
}

/* ---------- buttons ---------- */

const base = "inline-flex items-center justify-center gap-2 rounded-[3px] text-[14px] font-medium transition-[background-color,transform,border-color] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";
export const btn = {
  primary: cn(base, "h-11 bg-brand px-5 text-brand-ink hover:bg-brand-hover"),
  secondary: cn(base, "h-11 border border-hairline-strong bg-surface px-5 hover:border-ink/40"),
  ghost: cn(base, "h-9 px-3 text-muted-ink hover:bg-surface-2 hover:text-ink"),
};
export function LinkButton({ href, children, variant = "primary", external, className }: { href: string; children: ReactNode; variant?: keyof typeof btn; external?: boolean; className?: string }) {
  return external ? (
    <a href={href} target="_blank" rel="noreferrer" className={cn(btn[variant], className)}>{children}</a>
  ) : (
    <Link href={href} className={cn(btn[variant], className)}>{children}</Link>
  );
}

/* ---------- proof + data tags ---------- */

export function proofKind(url: string): string {
  if (url.includes("hashscan.io")) return "HashScan";
  if (url.includes("basescan.org")) return "BaseScan";
  if (url.includes("etherscan.io")) return "Etherscan";
  if (url.includes("app.ens.domains")) return "ENS app";
  if (url.includes("github.com")) return "GitHub";
  if (url.startsWith("/")) return "Live";
  try { return new URL(url).host.replace(/^www\./, ""); } catch { return "link"; }
}

/** A claim's proof: one chip, always opens the real thing. */
export function ProofChip({ href, label, className }: { href: string; label?: string; className?: string }) {
  const ext = !href.startsWith("/");
  const page = !ext && !/^\/(api|\.well-known)\//.test(href) && !/\.\w+$/.test(href); // routes and files are plain links: no prefetch
  const kind = proofKind(href);
  const inner = (
    <>
      <span className="size-1.5 rounded-full bg-stamp" aria-hidden />
      <span className="min-w-0 truncate">{label ?? kind}</span>
      {label && <span className="shrink-0 text-muted-foreground">{kind}</span>}
      <ArrowUpRight className="size-3" strokeWidth={2} aria-hidden />
    </>
  );
  const cls = cn("inline-flex min-h-6 max-w-full items-center gap-1.5 rounded-sm border border-hairline-strong bg-surface px-2 font-mono text-[11.5px] leading-5 text-stamp transition-colors hover:border-stamp hover:bg-brand-soft", className);
  return ext ? <a href={href} target="_blank" rel="noreferrer" className={cls}>{inner}</a> : page ? <Link href={href} className={cls}>{inner}</Link> : <a href={href} className={cls}>{inner}</a>;
}

export type DataKind = "live" | "sim" | "replay" | "drill" | "demo" | "estimate" | "future" | "ours";
export function DataTag({ kind = "live", at, stale }: { kind?: DataKind; at?: string | number | null; stale?: boolean }) {
  const chip = "inline-flex items-center rounded-sm px-1.5 font-mono text-[11px] leading-5";
  if (kind === "drill") return <span className={cn(chip, "stamp-in border border-warn font-semibold tracking-[0.04em] text-warn")}>DRILL</span>;
  if (kind === "demo") return <span className={cn(chip, "border border-hairline-strong text-muted-foreground")}>Demo data</span>;
  if (kind === "sim") return <span className={cn(chip, "gap-1 border border-hairline-strong bg-surface-2 text-sim")}><span className="size-1.5 rounded-full bg-sim" aria-hidden />Simulated</span>;
  if (kind === "replay") return <span className={cn(chip, "border border-hairline-strong bg-surface-2 text-sim")}>Replay</span>;
  if (kind === "estimate") return <span className={cn(chip, "est-tag bg-estimate-soft font-semibold")}>Estimate</span>;
  if (kind === "future") return <span className={cn(chip, "border border-hairline-strong text-muted-foreground")}>Future scope</span>;
  if (kind === "ours") return <span className={cn(chip, "border border-stamp/50 text-stamp")}>ours</span>;
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-[11px] leading-5", stale ? "text-warn" : "text-muted-foreground")}>
      <span className={cn("size-1.5 rounded-full", stale ? "bg-warn" : "pulse-dot bg-signal")} aria-hidden />
      {stale ? "stale" : "live"}
      {at ? <span>{ago(at)}</span> : null}
    </span>
  );
}

export function CopyButton({ text, label = "Copy", className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); toast.success("Copied"); setTimeout(() => setDone(false), 1500); } catch { toast.error("Could not copy"); } }}
      className={cn("inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-hairline-strong bg-surface px-2.5 text-[12px] text-muted-ink transition-colors hover:text-ink", className)}
      aria-label={label}
    >
      {done ? <Check className="size-3.5 text-good" strokeWidth={2} /> : <Copy className="size-3.5" strokeWidth={1.75} />}
      {done ? "Copied" : label}
    </button>
  );
}

export function Hash({ value, href, a = 6, b = 4, className }: { value: string; href?: string; a?: number; b?: number; className?: string }) {
  const body = <span title={value} className="font-mono text-[13px]">{shortHash(value, a, b)}</span>;
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      {href ? <a href={href} target="_blank" rel="noreferrer" className="text-signal underline decoration-transparent underline-offset-4 hover:decoration-signal">{body}</a> : body}
      <button type="button" aria-label="Copy" onClick={() => { navigator.clipboard?.writeText(value); toast.success("Copied"); }} className="text-muted-foreground hover:text-ink"><Copy className="size-3" /></button>
    </span>
  );
}

/* ---------- data display ---------- */

export function Stat({ label, value, sub, tag, href, className }: { label: string; value: ReactNode; sub?: ReactNode; tag?: ReactNode; href?: string; className?: string }) {
  const body = (
    <div className={cn("group h-full rounded-lg border border-hairline bg-surface p-4 transition-colors md:p-5", href && "hover:border-hairline-strong", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
        <p className="text-[13px] text-muted-foreground">{label}</p>
        {tag}
      </div>
      <p className="tabular mt-2 text-[34px] font-medium leading-[1.05] tracking-[-0.02em] md:text-[44px]">{value}</p>
      {sub && <p className="mt-2 text-[13px] leading-5 text-muted-foreground">{sub}</p>}
    </div>
  );
  return href ? <Link href={href} className="block h-full">{body}</Link> : body;
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-hairline-strong bg-surface-2/50 px-5 py-8 text-center">
      <p className="text-[15px] font-medium">{title}</p>
      {children && <p className="mx-auto mt-1.5 max-w-[48ch] text-[14px] leading-6 text-muted-foreground">{children}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({ what, onRetry }: { what: string; onRetry?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-warn/40 bg-warn-soft px-4 py-3 text-[14px]">
      <span className="text-warn">Could not load {what}. Showing nothing rather than a guess.</span>
      {onRetry && <button onClick={onRetry} className="inline-flex items-center gap-1.5 text-warn underline underline-offset-4"><RefreshCw className="size-3.5" /> Retry</button>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-surface-2", className)} aria-hidden />;
}

export function CodeBlock({ code, lang, title, className }: { code: string; lang?: string; title?: string; className?: string }) {
  return (
    <div className={cn("group relative overflow-hidden rounded-lg border border-hairline-strong bg-[#0d0e12] text-[#e7e8ee]", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2">
        <span className="font-mono text-[11.5px] text-white/50">{title ?? lang ?? "shell"}</span>
        <CopyButton text={code} className="h-7 border-white/15 bg-transparent text-white/70 hover:text-white" />
      </div>
      <pre tabIndex={0} aria-label="Code sample" className="overflow-x-auto p-4 font-mono text-[13px] leading-6 focus-visible:outline-2 focus-visible:outline-brand"><code>{code}</code></pre>
    </div>
  );
}

export function Tabs({ tabs, value, onChange, className }: { tabs: { id: string; label: string; count?: number }[]; value: string; onChange: (id: string) => void; className?: string }) {
  return (
    <div role="tablist" className={cn("inline-flex max-w-full overflow-x-auto rounded-[4px] border border-hairline-strong bg-surface p-0.5", className)}>
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={cn("h-9 shrink-0 rounded-[3px] px-3.5 text-[13px] transition-colors", value === t.id ? "bg-ink text-bg" : "text-muted-ink hover:text-ink")}>
          {t.label}{t.count != null && <span className="ml-1.5 font-mono text-[11px] opacity-60">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
