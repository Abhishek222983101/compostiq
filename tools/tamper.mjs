#!/usr/bin/env node
// DEMO ONLY, on your own database: edits one passport event the way a person with database access could, then Verify shows the break.
// Usage: node tools/tamper.mjs PWI-A-0041 [seq]      undo: node tools/untamper.mjs PWI-A-0041
import { neon } from "../apps/web/node_modules/@neondatabase/serverless/index.mjs";
import { loadEnv } from "./_lib.mjs";
loadEnv();
const [batch, seqArg] = [process.argv[2], process.argv[3]];
if (!batch) { console.error("usage: node tools/tamper.mjs BATCH [seq]"); process.exit(2); }
const sql = neon(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL);
const [ev] = seqArg ? await sql.query("select seq, payload from batch_events where batch=$1 and seq=$2", [batch, seqArg]) : await sql.query("select seq, payload from batch_events where batch=$1 and type in ('inspection','harvest') order by seq limit 1", [batch]);
if (!ev) { console.error("no such event"); process.exit(1); }
await sql.query("create table if not exists _tamper_backup (batch text, seq int, payload jsonb, primary key (batch, seq))");
await sql.query("insert into _tamper_backup values ($1,$2,$3::jsonb) on conflict do nothing", [batch, ev.seq, JSON.stringify(ev.payload)]);
await sql.query("alter table batch_events disable trigger batch_events_append_only"); // the owner can; that is the point of the demo
await sql.query("update batch_events set payload = payload || '{\"tampered\":true}'::jsonb where batch=$1 and seq=$2", [batch, ev.seq]);
await sql.query("alter table batch_events enable trigger batch_events_append_only");
console.log(`edited event #${ev.seq} of ${batch}. Now run: node tools/verify.mjs ${batch}   (it must name #${ev.seq})\nundo: node tools/untamper.mjs ${batch}`);
