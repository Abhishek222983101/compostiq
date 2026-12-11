import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { neon } from "@neondatabase/serverless";
import { IngestBody, signIngest, verifyChain, type StoredEvent } from "@ciq/engine";
import { encryptSecret, newSecret, toBytea, fingerprint } from "../src/lib/server/crypto";
import { handleIngest } from "../src/lib/server/ingest";
import { loadChain } from "../src/lib/server/chain-db";

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
const d = url && process.env.UNIT_SECRET_KEY ? describe : describe.skip;
const UNIT = "TST-A", BATCH = "TST-A-0001";

d("signed ingest (live Neon, throwaway unit TST-A)", () => {
  const sql = neon(url!);
  const secret = newSecret();
  const base = Date.UTC(2026, 5, 1, 10, 50, 0); // fixed clock so the hour-closing test is deterministic
  const nowS = Math.floor(base / 1000);
  const body = (a: number, b: number, startTs = nowS) => JSON.stringify(IngestBody.parse({ unit: UNIT, fw: "test", seq_from: a, seq_to: b, readings: Array.from({ length: b - a + 1 }, (_, i) => ({ seq: a + i, ts: startTs + i * 600, t_core: 41.5, t_amb: 28.2, moist_raw: 2100, weight_raw: 650000, lid: "closed" })), events: [] }));
  const send = async (raw: string, over: { sig?: string; ts?: number; unit?: string } = {}, at = base) => { const ts = over.ts ?? Math.floor(at / 1000); return handleIngest(raw, { unit: over.unit ?? UNIT, ts, sig: over.sig ?? (await signIngest(secret, UNIT, ts, raw)) }, { ip: "test" }, at); };

  beforeAll(async () => {
    await clean();
    await sql.query("insert into units (code, society, kind, label, interval_s, secret_enc, secret_fp) values ($1,'PWI','replay','TEST unit',600,$2::bytea,$3)", [UNIT, toBytea(encryptSecret(secret)), fingerprint(secret)]);
    await sql.query("insert into batches (code, society, unit, stage, opened_at, sim) values ($1,'PWI',$2,'active',$3,true)", [BATCH, UNIT, new Date(base - 3600_000).toISOString()]);
  });
  afterAll(clean);
  async function clean() {
    await sql.query("alter table batch_events disable trigger batch_events_append_only");
    await sql.query("delete from batch_events where batch = $1", [BATCH]);
    await sql.query("alter table batch_events enable trigger batch_events_append_only");
    await sql.query("delete from commands where unit = $1", [UNIT]); await sql.query("delete from anomalies where unit = $1", [UNIT]);
    await sql.query("delete from readings where unit = $1", [UNIT]); await sql.query("delete from quarantine where unit = $1", [UNIT]);
    await sql.query("delete from batches where code = $1", [BATCH]); await sql.query("delete from units where code = $1", [UNIT]);
  }
  const quarantined = async (reason: string) => Number(((await sql.query("select count(*)::int n from quarantine where unit = $1 and reason = $2", [UNIT, reason])) as { n: number }[])[0]!.n);

  it("stores a good signed batch of readings", async () => { const r = await send(body(1, 3)); expect(r.status).toBe(200); expect(r.body.last_seq).toBe(3); expect(Number(((await sql.query("select count(*)::int n from readings where unit = $1", [UNIT])) as { n: number }[])[0]!.n)).toBe(3); });
  it("rejects one flipped byte in the body, and quarantines it", async () => { const raw = body(4, 4); const sig = await signIngest(secret, UNIT, nowS, raw); const r = await send(raw.replace("41.5", "41.6"), { sig }); expect(r.status).toBe(401); expect(await quarantined("bad_sig")).toBe(1); });
  it("rejects a wrong secret and an unknown unit identically (no oracle)", async () => { const raw = body(4, 4); const a = await send(raw, { sig: await signIngest("z".repeat(64), UNIT, nowS, raw) }); const b = await handleIngest(raw, { unit: "ZZZ-Z", ts: nowS, sig: "v1=00" }, {}, base); expect(a.status).toBe(401); expect(b.status).toBe(401); expect(a.body).toEqual(b.body); });
  it("rejects stale and future timestamps", async () => { const raw = body(4, 4); expect((await send(raw, { ts: nowS - 400 })).status).toBe(401); expect((await send(raw, { ts: nowS + 400 })).status).toBe(401); expect(await quarantined("ts_window")).toBe(2); });
  it("rejects a replay with the next expected seq", async () => { const r = await send(body(1, 3)); expect(r.status).toBe(409); expect(r.body).toMatchObject({ error: "replay", expected_seq: 4 }); });
  it("rejects a gap and says where to resend from", async () => { const r = await send(body(6, 7)); expect(r.status).toBe(409); expect(r.body).toMatchObject({ error: "gap", expected_seq: 4 }); });
  it("accepts the resend from expected_seq, no gap stored", async () => { expect((await send(body(4, 7))).status).toBe(200); const rows = (await sql.query("select count(*)::int n, max(seq) - min(seq) + 1 as span from readings where unit = $1", [UNIT])) as { n: number; span: number }[]; expect(rows[0]!.n).toBe(7); expect(Number(rows[0]!.span)).toBe(7); });
  it("rejects malformed JSON, a lying seq range, a wrong unit in the body and oversize bodies", async () => {
    expect((await send("not json")).status).toBe(400);
    expect((await send(JSON.stringify({ unit: UNIT, fw: "t", seq_from: 8, seq_to: 20, readings: [] }))).status).toBe(400);
    expect((await send(body(8, 8).replace(UNIT, "PWI-A"))).status).toBe(400);
    expect((await send("x".repeat(70_000))).status).toBe(413);
  });
  it("never stores the 85 °C / -127 °C sentinels as temperatures", async () => {
    const raw = JSON.stringify({ unit: UNIT, fw: "t", seq_from: 8, seq_to: 9, readings: [{ seq: 8, ts: nowS + 30, t_core: 85, t_amb: 28, moist_raw: 2100, weight_raw: 650000, lid: "closed" }, { seq: 9, ts: nowS + 40, t_core: -127, t_amb: 28, moist_raw: 2100, weight_raw: 650000, lid: "closed" }], events: [] });
    expect((await send(raw)).status).toBe(200);
    const rows = (await sql.query("select t_core, flags from readings where unit = $1 and seq in (8,9) order by seq", [UNIT])) as { t_core: number | null; flags: string[] }[];
    expect(rows.every((r) => r.t_core === null && r.flags.includes("core_sentinel"))).toBe(true);
  });
  it("delivers queued commands in the response, once, and never an expired one", async () => {
    await sql.query("insert into commands (id, unit, batch, kind, params, requested_by, expires_at) values ('01TESTCMD0000000000000000A',$1,$2,'stir','{\"secs\":60}'::jsonb,'test', now() + interval '10 minutes'), ('01TESTCMD0000000000000000B',$1,$2,'stir','{\"secs\":60}'::jsonb,'test', now() - interval '1 minute')", [UNIT, BATCH]);
    const r = await send(body(10, 10));
    expect(r.status).toBe(200);
    const ids = (r.body.commands as { id: string }[]).map((c) => c.id);
    expect(ids).toEqual(["01TESTCMD0000000000000000A"]);
    const again = await send(body(11, 11)); expect((again.body.commands as unknown[]).length).toBe(0);
  });
  it("closes completed hours into the passport and the chain verifies", async () => {
    const later = base + 2 * 3600_000; // two clock hours later: hour 10:00 and 11:00 are complete
    const r = await send(body(12, 12, Math.floor(later / 1000)), {}, later);
    expect(r.status).toBe(200);
    const chain = (await loadChain(BATCH)) as StoredEvent[];
    expect(chain.some((e) => e.type === "readings_hour")).toBe(true);
    const h = chain.find((e) => e.type === "readings_hour")!;
    expect(h.payload).toMatchObject({ n: expect.any(Number), raw_sha256: expect.stringMatching(/^[0-9a-f]{64}$/) });
    expect((await verifyChain(chain)).ok).toBe(true);
  });
});
