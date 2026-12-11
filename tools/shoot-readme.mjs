#!/usr/bin/env node
// Regenerates the README screenshots from a running site. Usage: E2E_BASE=https://compostiq.vercel.app node tools/shoot-readme.mjs
import { chromium } from "../apps/web/node_modules/@playwright/test/index.mjs";
import { mkdirSync } from "node:fs";
const base = process.env.E2E_BASE ?? "http://localhost:3000";
const out = new URL("../docs/assets/shots/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const p = await ctx.newPage();
const shot = async (name, path, prep) => { await p.goto(base + path, { waitUntil: "networkidle" }); await p.waitForTimeout(2500); if (prep) await prep(); await p.screenshot({ path: `${out}${name}.png`, type: "png" }); console.log("shot", name); };
await shot("landing", "/", async () => { await p.evaluate(() => scrollTo(0, 0)); });
await shot("live", "/live", async () => { await p.evaluate(() => scrollTo(0, 420)); });
await shot("batch", "/b/PWI-A-0042", async () => { await p.evaluate(() => scrollTo(0, 380)); });
await shot("passport", "/p/GKP-B-0003", async () => { await p.getByRole("button", { name: "Verify", exact: true }).click(); await p.waitForTimeout(2600); await p.evaluate(() => scrollTo(0, 300)); });
await shot("passport-broken", "/p/GKP-B-0003", async () => { await p.getByRole("button", { name: /Break the chain/ }).click(); await p.waitForTimeout(3000); await p.evaluate(() => scrollTo(0, 300)); });
await shot("market", "/market", async () => { await p.evaluate(() => scrollTo(0, 300)); });
await shot("proofs", "/proofs", async () => { await p.evaluate(() => scrollTo(0, 260)); });
await shot("correct", "/correct?batch=PWI-B-0007", async () => { await p.evaluate(() => scrollTo(0, 280)); });
await b.close();
