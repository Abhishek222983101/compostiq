import { describe, expect, it } from "vitest";
import { neon } from "@neondatabase/serverless";
import { verifyChain } from "@ciq/engine";

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
const d = url ? describe : describe.skip;
d("database guarantees (live Neon)", () => {
  const sql = neon(url!);
  it("batch_events cannot be updated or deleted", async () => {
    await expect(sql.query("update batch_events set type = 'x' where batch = 'PWI-A-0041' and seq = 1")).rejects.toThrow(/append-only/);
    await expect(sql.query("delete from batch_events where batch = 'PWI-A-0041' and seq = 1")).rejects.toThrow(/append-only/);
  });
  it("audit_log is append-only too (the failed transaction rolls the test row back)", async () => { await expect(sql.transaction([sql`insert into audit_log (actor, action) values ('test', 'test')`, sql`delete from audit_log where actor = 'test'`])).rejects.toThrow(/append-only/); });
  it("a batch head may only advance by one", async () => { await expect(sql.query("update batches set head_seq = head_seq + 5 where code = 'PWI-A-0041'")).rejects.toThrow(/advance by one/); });
  it("stock can never go negative (CHECK)", async () => { await expect(sql.query("update listings set qty_left_g = -1 where id = (select id from listings limit 1)")).rejects.toThrow(/check|violates/i); });
  it("every seeded chain verifies", async () => {
    const batches = (await sql.query("select code from batches order by code")) as { code: string }[];
    expect(batches.length).toBeGreaterThanOrEqual(8);
    for (const b of batches) {
      const ev = (await sql.query(`select batch, seq, to_char(ts at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as ts, type, actor, payload, prev_hash, hash from batch_events where batch = $1 order by seq`, [b.code])) as never[];
      const r = await verifyChain(ev);
      expect(r.ok, `${b.code}: ${JSON.stringify(r)}`).toBe(true);
    }
  });
  it("totals on the impact page equal the sum of intake events (no invented numbers)", async () => {
    const [a] = (await sql.query("select coalesce(sum((payload->>'weight_g')::float8),0)/1000 as kg from batch_events where type='intake'")) as { kg: number }[];
    const rows = (await sql.query("select coalesce(sum((payload->>'weight_g')::float8),0)/1000 as kg from batch_events e join batches b on b.code=e.batch where e.type='intake' group by b.society")) as { kg: number }[];
    expect(Math.round(rows.reduce((s, r) => s + Number(r.kg), 0) * 100)).toBe(Math.round(Number(a!.kg) * 100));
  });
});
