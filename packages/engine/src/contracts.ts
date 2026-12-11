import { z } from "zod";

/** What a unit sends. Every number is a raw sensor value; the server calibrates. */
export const ReadingIn = z.object({
  seq: z.number().int().positive(),
  ts: z.number().int().positive(), // epoch seconds, device clock (NTP)
  t_core: z.number().min(-130).max(150).nullable(),
  t_amb: z.number().min(-130).max(150).nullable(),
  moist_raw: z.number().int().min(0).max(4095).nullable(),
  weight_raw: z.number().int().min(-8_388_608).max(8_388_607).nullable(),
  motor_ma: z.number().int().min(0).max(20000).nullable().optional(),
  lid: z.enum(["closed", "open"]),
  tank: z.enum(["ok", "empty"]).optional(),
});
export type ReadingIn = z.infer<typeof ReadingIn>;

export const DeviceEventIn = z.object({
  seq: z.number().int().positive(), // the reading seq the event sits next to
  ts: z.number().int().positive(),
  type: z.enum(["boot", "fault", "cmd_started", "cmd_done", "cmd_refused", "stir_manual", "intake"]),
  data: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).default({}),
});
export type DeviceEventIn = z.infer<typeof DeviceEventIn>;

export const IngestBody = z.object({
  unit: z.string().regex(/^[A-Z]{3}-[A-Z]$/),
  fw: z.string().max(32),
  seq_from: z.number().int().positive(),
  seq_to: z.number().int().positive(),
  readings: z.array(ReadingIn).min(1).max(120),
  events: z.array(DeviceEventIn).max(60).default([]),
}).refine((b) => b.seq_to >= b.seq_from && b.seq_to - b.seq_from + 1 === b.readings.length, { message: "seq range must match readings" })
  .refine((b) => b.readings.every((r, i) => r.seq === b.seq_from + i), { message: "readings must be consecutive" });
export type IngestBody = z.infer<typeof IngestBody>;

export type Calibration = {
  moisture: { model: "linear" | "quadratic"; coeffs: number[]; r2?: number };
  load: { offset: number; scale: number };
  temp_core_offset: number;
  temp_amb_offset: number;
};

export type Estimate = {
  kind: "estimate";
  what: "maturity";
  model_version: string;
  progress: { low: number; mid: number; high: number };
  days_to_ready: { low: number; mid: number; high: number } | null;
  phase: string;
  suggestion: "keep_going" | "keep_curing" | "inspect_now";
  reasons: string[];
  as_of: string;
};

export type Recommendation = {
  kind: "water" | "dry" | "none";
  amount: number; // litres (water) or kg (dry matter)
  unit: "L" | "kg";
  capped: boolean;
  reason: string;
  formula: { name: string; text: string; inputs: Record<string, number>; result: number };
  wait_minutes: number;
  expected_moisture: number; // percent after this step (if not capped)
};

export type Anomaly = { code: AnomalyCode; severity: "info" | "warn" | "risk"; detail: Record<string, unknown>; suggested: string };
export type AnomalyCode =
  | "TEMP_SENTINEL" | "FLATLINE" | "STALE" | "OFFLINE" | "TOO_HOT" | "TOO_WET" | "TOO_DRY"
  | "STALLED" | "WEIGHT_JUMP" | "ROBUST_Z" | "INGEST_REJECTED" | "LID_OPEN" | "SEQ_GAP" | "CORRECTION_FAILED";
