"use client";
import useSWR from "swr";

const fetcher = async (url: string) => {
  const r = await fetch(url, { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
};

/** Polls a read route; keeps the last good value on error (stale, never zero) and pauses in hidden tabs. */
export function useLive<T = unknown>(url: string | null, every = 10000) {
  const { data, error, isLoading, mutate } = useSWR<T>(url, fetcher, {
    refreshInterval: every,
    refreshWhenHidden: false,
    revalidateOnFocus: true,
    dedupingInterval: 2000,
    keepPreviousData: true,
  });
  return { data, error: error as Error | undefined, loading: isLoading && !data, stale: !!error && !!data, refresh: mutate };
}

export type UnitRow = {
  code: string; kind: "real" | "simulated" | "replay"; society: string; status: "online" | "offline" | "fault";
  batch: string | null; phase: string | null; t_core: number | null; t_amb: number | null; moisture: number | null; weight_kg: number | null;
  last_seen: string | null; faults: string[];
};
export type FleetData = { units: UnitRow[]; totals: { wet_in_today_kg: number; active_batches: number; corrections_today: number; improved_today: number; open_alerts: number }; as_of: string };

export const ago = (iso?: string | number | null) => {
  if (!iso) return "";
  const t = typeof iso === "number" ? iso * 1000 : new Date(iso).getTime();
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 90) return `${s} s ago`;
  if (s < 5400) return `${Math.round(s / 60)} min ago`;
  if (s < 172800) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
};
export const shortHash = (h: string, a = 6, b = 4) => (h.length > a + b + 3 ? `${h.slice(0, a)}…${h.slice(-b)}` : h);
export const inr = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
export const kg = (n: number, d = 1) => `${n.toLocaleString("en-IN", { maximumFractionDigits: d })} kg`;
