import { ulid } from "ulid";
import { IngestBody, signIngest, decide, onEvent, calibrateReading, detectAnomalies, type SafetyState } from "@ciq/engine";
import vectors from "../../../../../../../packages/engine/src/safety-vectors.json";
import { errorResponse, requireRole } from "@/lib/server/auth";
import { sql } from "@/lib/server/db";
import { decryptSecret, encryptSecret, fingerprint, newSecret, toBytea } from "@/lib/server/crypto";
import { handleIngest } from "@/lib/server/ingest";

export const maxDuration = 30;
const base = (o: object) => ({ ...vectors.defaults, ...o }) as SafetyState;
export type DrillStep = { n: number; title: string; tried: string; result: string; pass: boolean; proof: string; vector?: string };

async function drillUnit() {
  const db = sql();
  let [u] = (await db`select code, secret_enc from units where code = 'DRL-A'`) as { code: string; secret_enc: Buffer }[];
  if (!u) {
    const secret = newSecret();
    await db`insert into units (code, society, kind, label, fw_version, interval_s, secret_enc, secret_fp, status) values ('DRL-A', 'PWI', 'replay', 'DRILL unit (never mixed with batches)', 'drill', 60, ${toBytea(encryptSecret(secret))}::bytea, ${fingerprint(secret)}, 'offline')`;
    [u] = (await db`select code, secret_enc from units where code = 'DRL-A'`) as { code: string; secret_enc: Buffer }[];
  }
  return { secret: decryptSecret(u!.secret_enc) };
}

/** Six labelled safety steps. Steps 1-3 and 6 run the shared safety table; 4 runs the real calibration and anomaly code; 5 sends real signed batches through the real ingest, including a deliberate gap. Nothing here enters a batch passport. */
export async function POST() {
  try {
    const s = await requireRole("operator", "platform_admin", "society_admin");
    const steps: DrillStep[] = [];
    const lid = vectors.events.find((v) => v.id === "E-1")!; const r1 = onEvent(base(lid.state), lid.event as never);
    steps.push({ n: 1, title: "Lid opens during a stir", tried: "Motor running, someone lifts the lid", result: r1.stop ? `Motor stopped (${r1.reason}) within ${r1.within_ms} ms.` : "Motor kept running.", pass: r1.stop && r1.reason === "lid_open_stop" && (r1.within_ms ?? 999) <= 100, proof: "E-1 in safety-vectors.json; firmware runs the same vector", vector: "E-1" });
    const big = decide(base({}), { kind: "spray", ml: 5000 });
    steps.push({ n: 2, title: "Someone asks for a 5 L spray", tried: "Spray 5000 ml (cap is 1500 per cycle, 3000 per day)", result: big.allow ? "Allowed." : `Refused: ${big.reason}.`, pass: !big.allow && big.reason === "over_cycle_cap", proof: "S-3a in safety-vectors.json", vector: "S-3a" });
    const empty = decide(base({ tank_l: 0.2 }), { kind: "spray", ml: 900 });
    steps.push({ n: 3, title: "The water tank is empty", tried: "Spray 900 ml with 0.2 L in the tank", result: empty.allow ? "Allowed." : `Refused: ${empty.reason}.`, pass: !empty.allow && empty.reason === "tank_empty", proof: "S-4 in safety-vectors.json", vector: "S-4" });
    const cal = calibrateReading({ seq: 1, ts: 1, t_core: -127, t_amb: 28, moist_raw: 2000, weight_raw: 600000, lid: "closed" });
    const now = Date.now();
    const an = detectAnomalies({ now_ms: now, kind: "replay", interval_s: 60, last_seen_ms: now - 30_000, recent: [{ ts: now - 30_000, core: cal.t_core, amb: cal.t_amb, moist: cal.moist_pct, weight_g: cal.weight_g, flags: cal.flags }], phase: "thermophilic", age_h: 100, intake_recent: false, moisture_band: { low: 50, high: 60 } });
    const sent = an.find((a) => a.code === "TEMP_SENTINEL");
    steps.push({ n: 4, title: "The temperature probe is unplugged", tried: "Probe reads −127 °C (disconnected)", result: sent ? `Stored as no value, never as a temperature. Alert raised: ${sent.suggested}` : "Not caught.", pass: !!sent && cal.t_core === null, proof: "rules.test.ts: sentinel flag; calibrate.ts", });
    // step 5: Wi-Fi drops. Send 1-3, then 5-6 (gap, refused with expected_seq), then 4-6 (accepted): no gap in the stored series.
    const { secret } = await drillUnit();
    const db = sql();
    const [last] = (await db`select last_seq from units where code = 'DRL-A'`) as { last_seq: number }[];
    const start = Number(last!.last_seq) + 1;
    const mk = (a: number, b: number) => { const t = Math.floor(Date.now() / 1000); const readings = Array.from({ length: b - a + 1 }, (_, i) => ({ seq: a + i, ts: t - (b - a - i) * 60, t_core: 41, t_amb: 28, moist_raw: 2000, weight_raw: 650000, lid: "closed" as const })); return JSON.stringify(IngestBody.parse({ unit: "DRL-A", fw: "drill", seq_from: a, seq_to: b, readings, events: [] })); };
    const send = async (body: string) => { const ts = Math.floor(Date.now() / 1000); return handleIngest(body, { unit: "DRL-A", ts, sig: await signIngest(secret, "DRL-A", ts, body) }, { ip: "drill" }); };
    const r_a = await send(mk(start, start + 2)); const r_b = await send(mk(start + 4, start + 5)); const r_c = await send(mk(start + 3, start + 5));
    const [cnt] = (await db`select count(*)::int n, max(seq) - min(seq) + 1 as span from readings where unit = 'DRL-A' and seq between ${start} and ${start + 5}`) as { n: number; span: number }[];
    const ok5 = r_a.status === 200 && r_b.status === 409 && (r_b.body as { expected_seq?: number }).expected_seq === start + 3 && r_c.status === 200 && cnt!.n === 6;
    steps.push({ n: 5, title: "Wi-Fi drops, readings arrive out of order", tried: `Sent ${start}–${start + 2}, then ${start + 4}–${start + 5} (a gap), then the missing ${start + 3} onward`, result: ok5 ? `Gap refused with expected_seq ${start + 3}; unit resent; all 6 readings stored, none missing.` : "Gap handling failed.", pass: ok5, proof: "Real signed ingest on drill unit DRL-A (readings table)" });
    const pw = vectors.events.find((v) => v.id === "E-6")!; const r6 = onEvent(base(pw.state), pw.event as never);
    steps.push({ n: 6, title: "Power is cut, then restored", tried: "A spray is running when power drops", result: r6.stop ? "On boot every output starts off (boot_outputs_off). Nothing restarts by itself." : "Output stayed on.", pass: r6.stop && r6.reason === "boot_outputs_off", proof: "E-6 in safety-vectors.json", vector: "E-6" });
    const id = ulid();
    await db`insert into drills (id, unit, steps, started_by) values (${id}, 'DRL-A', ${JSON.stringify(steps)}::jsonb, ${s.uid})`;
    return Response.json({ id, label: "DRILL", steps, passed: steps.every((x) => x.pass) });
  } catch (e) { return errorResponse(e); }
}

export async function GET() {
  try {
    const [d] = (await sql()`select id, steps, created_at from drills order by created_at desc limit 1`) as { id: string; steps: DrillStep[]; created_at: string }[];
    return Response.json({ label: "DRILL", last: d ?? null });
  } catch (e) { return errorResponse(e); }
}
