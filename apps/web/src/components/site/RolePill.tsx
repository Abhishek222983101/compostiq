"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR, { mutate } from "swr";
import { UserRound, LogOut } from "lucide-react";
import { ROLE_LABEL, type Role } from "@/lib/session";

type Me = { session: { role: Role; name: string; society: string | null } | null };
const fetcher = (u: string) => fetch(u).then((r) => r.json());

export function RolePill() {
  const router = useRouter();
  const { data } = useSWR<Me>("/api/auth/me", fetcher, { revalidateOnFocus: true });
  const s = data?.session;
  if (!s) return <Link href="/login" className="hidden h-8 items-center gap-1.5 rounded-sm border border-hairline-strong px-2.5 text-[13px] text-muted-foreground transition-colors hover:bg-surface-2 hover:text-ink md:inline-flex"><UserRound className="size-3.5" strokeWidth={1.75} aria-hidden />Sign in</Link>;
  return (
    <div className="hidden items-center gap-1 md:flex">
      <Link href="/login" title="Switch role" className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-hairline-strong px-2.5 text-[13px] text-ink transition-colors hover:bg-surface-2">
        <UserRound className="size-3.5 text-brand" strokeWidth={1.75} aria-hidden />{ROLE_LABEL[s.role]}
      </Link>
      <button type="button" aria-label="Sign out" className="inline-flex size-8 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-surface-2 hover:text-ink"
        onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); await mutate("/api/auth/me"); router.refresh(); }}>
        <LogOut className="size-3.5" strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  );
}
