#!/usr/bin/env node
// Sends one signed reading. The unit secret is read from the environment, never from argv.
// Usage: UNIT_SECRET=<hex> node tools/sign-sample.mjs PWI-A [--bad-sig | --replay | --gap]
import { APP, hmac, loadEnv, sha256 } from "./_lib.mjs";
loadEnv();
const unit = process.argv[2];
const secret = process.env.UNIT_SECRET;
if (!unit || !secret) { console.error("usage: UNIT_SECRET=<hex> node tools/sign-sample.mjs PWI-A [--bad-sig|--replay|--gap]"); process.exit(2); }
const flag = process.argv[3];
const probe = await fetch(`${APP}/api/data/unit/${unit}`).then((r) => r.json());
let seq = Number(probe.unit.last_seq) + 1;
if (flag === "--replay") seq = Number(probe.unit.last_seq);
if (flag === "--gap") seq += 5;
const t = Math.floor(Date.now() / 1000);
const body = JSON.stringify({ unit, fw: "tool-0.1", seq_from: seq, seq_to: seq, readings: [{ seq, ts: t, t_core: 41.2, t_amb: 28.4, moist_raw: 2100, weight_raw: 640000, lid: "closed" }], events: [] });
let sig = `v1=${hmac(secret, `${unit}.${t}.${sha256(body)}`)}`;
if (flag === "--bad-sig") sig = sig.slice(0, -2) + (sig.endsWith("0") ? "1" : "0");
const r = await fetch(`${APP}/api/device/ingest`, { method: "POST", headers: { "x-ciq-unit": unit, "x-ciq-timestamp": String(t), "x-ciq-signature": sig }, body });
console.log(r.status, await r.text());
