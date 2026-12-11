#!/usr/bin/env node
// Verify a batch passport from a terminal, trusting nothing but SHA-256. Usage: node tools/verify.mjs PWI-A-0041 [--app https://host]
import { APP, GENESIS, hashEvent } from "./_lib.mjs";
const code = process.argv[2];
const app = process.argv.includes("--app") ? process.argv[process.argv.indexOf("--app") + 1] : APP;
if (!code || !/^[A-Z]{3}-[A-Z]-\d{4}$/.test(code)) { console.error("usage: node tools/verify.mjs PWI-A-0041 [--app URL]"); process.exit(2); }
const res = await fetch(`${app}/api/p/${code}`);
if (!res.ok) { console.error(`HTTP ${res.status}: ${(await res.json().catch(() => ({}))).error ?? "failed"}`); process.exit(2); }
const { chain } = await res.json();
let prev = GENESIS;
for (const e of chain) {
  const bad = e.seq !== (chain.indexOf(e) + 1) ? "seq_gap" : e.prev_hash !== prev ? "prev_hash_mismatch" : hashEvent(prev, e) !== e.hash ? "hash_mismatch" : null;
  if (bad) { console.log(`CHAIN BROKEN at event #${e.seq} (${bad}) in ${code}`); process.exit(1); }
  prev = e.hash;
}
console.log(`CHAIN INTACT: ${chain.length} events verified for ${code}. head ${prev.slice(0, 12)}…`);
