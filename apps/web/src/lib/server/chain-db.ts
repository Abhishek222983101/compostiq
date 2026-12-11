import "server-only";
import { hashEvent, type StoredEvent } from "@ciq/engine";
import { sql } from "./db";

export type NewEvent = { type: string; actor: string; payload: Record<string, unknown>; ts?: string };

/**
 * Append one event to a batch's passport. Race-safe without an interactive transaction: the head is advanced by a conditional UPDATE and the event
 * is inserted in the same statement; if another writer moved the head first, zero rows come back and we recompute from the new head.
 */
export async function appendEvent(batch: string, ev: NewEvent): Promise<StoredEvent> {
  const db = sql();
  for (let attempt = 0; attempt < 6; attempt++) {
    const rows = (await db`select head_seq, head_hash from batches where code = ${batch}`) as { head_seq: number; head_hash: string }[];
    const head = rows[0];
    if (!head) throw new Error(`unknown batch ${batch}`);
    const ts = ev.ts ?? new Date().toISOString();
    const seq = head.head_seq + 1;
    const chain = { batch, seq, ts, type: ev.type, actor: ev.actor, payload: ev.payload };
    const hash = await hashEvent(head.head_hash, chain);
    const done = await db`
      with upd as (update batches set head_seq = ${seq}, head_hash = ${hash} where code = ${batch} and head_seq = ${head.head_seq} returning code)
      insert into batch_events (batch, seq, ts, type, actor, payload, prev_hash, hash)
      select ${batch}, ${seq}, ${ts}::timestamptz, ${ev.type}, ${ev.actor}, ${JSON.stringify(ev.payload)}::jsonb, ${head.head_hash}, ${hash} from upd
      returning seq`;
    if (done.length) return { ...chain, prev_hash: head.head_hash, hash };
  }
  throw new Error("could not append event: batch head kept moving");
}

export const TS_FMT = `to_char(ts at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

export async function loadChain(batch: string): Promise<StoredEvent[]> {
  const rows = (await sql()`select batch, seq, to_char(ts at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as ts, type, actor, payload, prev_hash, hash from batch_events where batch = ${batch} order by seq`) as StoredEvent[];
  return rows;
}
