"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { post } from "@/lib/ui/api";

export function FulfilButton({ id }: { id: string }) {
  const router = useRouter(); const [busy, setBusy] = useState(false);
  return <button disabled={busy} onClick={async () => { setBusy(true); const r = await post(`/api/orders/${id}/fulfil`); if (r.ok) { toast.success("Order fulfilled. Recorded in the passport."); router.refresh(); } setBusy(false); }} className="h-9 rounded-md border border-hairline-strong px-3 text-[13.5px] hover:border-ink/40 disabled:opacity-50">{busy ? "…" : "Mark fulfilled"}</button>;
}
export function ReuseForm({ batch, maxG }: { batch: string; maxG: number }) {
  const router = useRouter(); const [kg, setKg] = useState(0.5); const [busy, setBusy] = useState(false);
  return <div className="flex flex-wrap items-center gap-2"><label className="font-mono text-[12.5px] text-muted-foreground" htmlFor={`r${batch}`}>kg for the society garden</label><input id={`r${batch}`} type="number" min={0.1} step={0.1} max={maxG / 1000} value={kg} onChange={(e) => setKg(Number(e.target.value))} className="h-10 w-20 rounded-md border border-hairline-strong bg-surface px-2 text-[14px]" /><button disabled={busy} onClick={async () => { setBusy(true); const r = await post("/api/orders", { kind: "internal_reuse", batch, qty_g: Math.round(kg * 1000) }); if (r.ok) { toast.success("Recorded as internal reuse."); router.refresh(); } setBusy(false); }} className="h-10 rounded-md bg-brand px-4 text-[14px] font-medium text-brand-ink hover:bg-brand-hover disabled:opacity-50">Use it</button></div>;
}
