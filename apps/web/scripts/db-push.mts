/* Applies db/schema.sql using the direct (unpooled) connection. Usage: pnpm db:push */
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set (load .env)");
const sql = neon(url);
const text = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");
// Split on statement ends outside $$ blocks.
const stmts: string[] = [];
let cur = "", inDollar = false;
for (const line of text.split("\n")) {
  if (line.trim().startsWith("--")) continue;
  cur += line + "\n";
  if ((line.match(/\$\$/g) ?? []).length % 2 === 1) inDollar = !inDollar;
  if (!inDollar && line.trimEnd().endsWith(";")) { stmts.push(cur.trim()); cur = ""; }
}
for (const s of stmts) await sql.query(s);
const [{ n }] = (await sql.query("select count(*)::int as n from information_schema.tables where table_schema='public'")) as { n: number }[];
console.log(`schema applied: ${stmts.length} statements, ${n} tables`);
