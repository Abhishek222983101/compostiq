#!/usr/bin/env node
import { neon } from "../apps/web/node_modules/@neondatabase/serverless/index.mjs";
import { loadEnv } from "./_lib.mjs";
loadEnv();
const batch = process.argv[2];
if (!batch) { console.error("usage: node tools/untamper.mjs BATCH"); process.exit(2); }
const sql = neon(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL);
const rows = await sql.query("select seq, payload from _tamper_backup where batch=$1", [batch]);
await sql.query("alter table batch_events disable trigger batch_events_append_only");
for (const r of rows) await sql.query("update batch_events set payload=$3::jsonb where batch=$1 and seq=$2", [batch, r.seq, JSON.stringify(r.payload)]);
await sql.query("alter table batch_events enable trigger batch_events_append_only");
await sql.query("delete from _tamper_backup where batch=$1", [batch]);
console.log(`restored ${rows.length} event(s) of ${batch}`);
