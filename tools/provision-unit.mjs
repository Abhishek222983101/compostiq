#!/usr/bin/env node
// Creates or rotates a unit's secret. Prints the secret ONCE, for the firmware's NVS setup; the database keeps it AES-256-GCM encrypted.
// Usage: node tools/provision-unit.mjs PWI-A [--real]   (--real also switches the unit from simulated to real and stops the simulator for it)
import { createCipheriv, randomBytes, createHash } from "node:crypto";
import { neon } from "../apps/web/node_modules/@neondatabase/serverless/index.mjs";
import { loadEnv, newSecret } from "./_lib.mjs";
loadEnv();
const unit = process.argv[2];
if (!unit || !/^[A-Z]{3}-[A-Z]$/.test(unit)) { console.error("usage: node tools/provision-unit.mjs PWI-A [--real]"); process.exit(2); }
const key = Buffer.from(process.env.UNIT_SECRET_KEY ?? "", "hex");
if (key.length !== 32) { console.error("UNIT_SECRET_KEY missing in .env"); process.exit(2); }
const secret = newSecret();
const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key, iv);
const ct = Buffer.concat([c.update(secret, "utf8"), c.final()]);
const enc = Buffer.concat([iv, c.getAuthTag(), ct]);
const sql = neon(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL);
const rows = await sql.query("update units set secret_enc = $2::bytea, secret_fp = $3 where code = $1 returning code, kind", [unit, `\\x${enc.toString("hex")}`, createHash("sha256").update(secret).digest("hex").slice(0, 12)]);
if (!rows.length) { console.error(`no such unit ${unit}. Seed it first (pnpm db:seed).`); process.exit(1); }
if (process.argv.includes("--real")) await sql.query("update units set kind = 'real', status = 'offline' where code = $1", [unit]);
console.log(`unit ${unit} secret rotated${process.argv.includes("--real") ? " and unit marked REAL" : ""}.\nPut this in the firmware NVS (shown once, not stored in clear):\n\n${secret}\n`);
