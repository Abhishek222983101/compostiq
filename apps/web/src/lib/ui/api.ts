"use client";
import { toast } from "sonner";

export async function post<T = Record<string, unknown>>(url: string, body?: unknown, opts: { quiet?: boolean } = {}): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    const data = (await r.json().catch(() => ({}))) as T & { error?: string };
    if (!r.ok && !opts.quiet) toast.error(data.error ?? "That didn't work. Try again.");
    return { ok: r.ok, status: r.status, data };
  } catch {
    if (!opts.quiet) toast.error("Network problem. Your input is kept; try again.");
    return { ok: false, status: 0, data: { error: "network" } as T & { error?: string } };
  }
}
