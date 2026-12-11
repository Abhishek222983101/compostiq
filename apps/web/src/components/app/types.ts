import type { Estimate, Recommendation } from "@ciq/engine";

export type BatchState = {
  phase?: string; since?: string | null; peak_core?: number | null; dt_now?: number | null; trend?: string | null; longest_ge55_h?: number; age_h?: number;
  estimate?: Estimate; recommendation?: Recommendation | null; stir?: { due: boolean; urgent: boolean; since_h: number; reason: string };
  mass_kg?: number | null; moisture_pct?: number | null; core_c?: number | null; amb_c?: number | null; computed_at?: string;
};
export type EventRow = { seq: number; ts: string; type: string; actor: string; payload: Record<string, unknown>; hash: string };
export type BatchResp = {
  batch: { code: string; society: string; unit: string; stage: string; phase: string | null; grade: string | null; source: string | null; start_mass_g: number | null; final_mass_g: number | null; opened_at: string; harvested_at: string | null; head_seq: number; head_hash: string; sim: boolean; unit_kind: string };
  state: BatchState;
  hourly: { ts: number; core: number | null; amb: number | null; moist: number | null; weight: number | null }[];
  recent: { ts: number; t_core: number | null; t_amb: number | null; moist_pct: number | null; weight_g: number | null }[];
  events: EventRow[];
  corrections: { id: string; kind: string; before: { moisture_pct: number }; after: { moisture_pct?: number } | null; outcome: string; created_at: string; measured_at: string | null; recommendation: Recommendation }[];
  inspections: { id: string; result: string; gi: number | null; checklist: Record<string, unknown>; germination: Record<string, number> | null; notes: string | null; created_at: string; photos: number }[];
  bags: { code: string; qty_g: number; status: string }[];
  listing: { id: string; grade: string; qty_g: number; qty_left_g: number; price_low: number; price_high: number; status: string } | null;
};
export type UnitResp = {
  unit: { code: string; society: string; kind: "real" | "simulated" | "replay"; label: string; fw_version: string | null; last_seq: string; last_seen_at: string | null; interval_s: number; status: string };
  series: { ts: number; t_core: number | null; t_amb: number | null; moist_pct: number | null; weight_g: number | null; lid: string }[];
  anomalies: { id: number; code: string; severity: "info" | "warn" | "risk"; suggested: string; opened_at: string; closed_at: string | null }[];
  commands: { id: string; kind: string; params: Record<string, number>; status: string; refused_reason: string | null; requested_by: string; created_at: string; done_at: string | null }[];
  batch: { code: string; stage: string; phase: string | null; state: BatchState; opened_at: string } | null;
};
export const kindTag = (k: string) => (k === "real" ? "live" : k === "replay" ? "replay" : "sim") as "live" | "replay" | "sim";
export const stageLabel: Record<string, string> = { active: "Active", curing: "Curing", ready: "Ready for harvest", harvested: "Harvested", packaged: "Packaged" };
