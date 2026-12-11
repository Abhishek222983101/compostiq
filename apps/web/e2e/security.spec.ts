import { expect, test, type APIRequestContext } from "@playwright/test";

const login = async (r: APIRequestContext, role: string) => { const res = await r.post("/api/auth/login", { data: { role } }); expect(res.ok()).toBeTruthy(); };
const stir = { kind: "stir", secs: 60 };

test.describe("auth and isolation", () => {
  test("no cookie: every write is 401", async ({ request }) => {
    for (const [url, data] of [["/api/units/PWI-B/commands", stir], ["/api/corrections", { batch: "PWI-B-0007" }], ["/api/batches/PWI-C-0012/stage", { to: "curing" }], ["/api/orders", { kind: "sale", listing: "x", qty_g: 500 }], ["/api/drill/run", {}], ["/api/units/PWI-B/inject", { what: "offline" }]] as const) {
      const r = await request.post(url, { data }); expect(r.status(), url).toBe(401);
    }
  });
  test("a forged or tampered cookie is rejected", async ({ request }) => {
    const r = await request.post("/api/units/PWI-B/commands", { data: stir, headers: { cookie: "ciq_session=eyJyb2xlIjoicGxhdGZvcm1fYWRtaW4ifQ.AAAA" } });
    expect(r.status()).toBe(401);
  });
  test("operator of PWI cannot touch GKP (IDOR by id)", async ({ request }) => {
    await login(request, "operator");
    expect((await request.post("/api/units/GKP-A/commands", { data: stir })).status()).toBe(403);
    expect((await request.post("/api/batches/GKP-B-0004/stage", { data: { to: "ready" } })).status()).toBe(403);
    expect((await request.post("/api/corrections", { data: { batch: "GKP-C-0009" } })).status()).toBe(403);
    expect((await request.get("/api/data/society/GKP")).status()).toBe(403);
    expect((await request.get("/api/compliance/GKP?format=csv")).status()).toBe(403);
  });
  test("role limits: operator cannot buy, buyer cannot command, only a society admin lists", async ({ request, playwright }) => {
    await login(request, "operator");
    expect((await request.post("/api/orders", { data: { kind: "sale", listing: "x", qty_g: 500 } })).status()).toBe(403);
    expect((await request.post("/api/listings", { data: { batch: "PWI-A-0041", bags: ["PWI-A-0041-B01"] } })).status()).toBe(403);
    const buyer = await playwright.request.newContext({ baseURL: process.env.E2E_BASE ?? "http://localhost:3000" });
    await login(buyer, "buyer");
    expect((await buyer.post("/api/units/PWI-B/commands", { data: stir })).status()).toBe(403);
    expect((await buyer.get("/api/data/society/PWI")).status()).toBe(403);
    await buyer.dispose();
  });
  test("society admin sees own society, platform admin sees all", async ({ request, playwright }) => {
    await login(request, "society_admin");
    expect((await request.get("/api/data/society/PWI")).status()).toBe(200);
    expect((await request.get("/api/data/society/GKP")).status()).toBe(403);
    const p = await playwright.request.newContext({ baseURL: process.env.E2E_BASE ?? "http://localhost:3000" });
    await login(p, "platform_admin");
    expect((await p.get("/api/data/society/GKP")).status()).toBe(200);
    await p.dispose();
  });
  test("session cookie is HttpOnly and SameSite", async ({ request }) => {
    const r = await request.post("/api/auth/login", { data: { role: "operator" } });
    const c = r.headers()["set-cookie"] ?? ""; expect(c).toMatch(/HttpOnly/i); expect(c).toMatch(/SameSite=Lax/i);
  });
});

test.describe("device endpoint and public data", () => {
  test("an unauthenticated bad signature cannot flag a unit as faulty", async ({ request }) => {
    await request.post("/api/device/ingest", { data: "{}", headers: { "x-ciq-unit": "PWI-A", "x-ciq-timestamp": String(Math.floor(Date.now() / 1000)), "x-ciq-signature": "v1=" + "1".repeat(64) } });
    const u = await (await request.get("/api/data/unit/PWI-A")).json();
    expect(u.anomalies.filter((a: { code: string; closed_at: string | null }) => a.code === "INGEST_REJECTED" && !a.closed_at)).toEqual([]);
  });
  test("ingest rejects unsigned, bad-signature and oversize requests", async ({ request }) => {
    expect((await request.post("/api/device/ingest", { data: "{}" })).status()).toBe(401);
    expect((await request.post("/api/device/ingest", { data: "{}", headers: { "x-ciq-unit": "PWI-A", "x-ciq-timestamp": String(Math.floor(Date.now() / 1000)), "x-ciq-signature": "v1=" + "0".repeat(64) } })).status()).toBe(401);
    expect((await request.post("/api/device/ingest", { data: "x".repeat(70_000), headers: { "content-type": "text/plain" } })).status()).toBe(413);
  });
  test("cron is closed without the bearer secret", async ({ request }) => { expect((await request.get("/api/cron/sim")).status()).toBe(401); });
  test("public passport and fleet JSON never leak secrets", async ({ request }) => {
    for (const u of ["/api/p/PWI-A-0041", "/api/data/fleet", "/api/data/unit/PWI-A", "/api/data/batch/PWI-A-0042", "/api/data/status"]) { const t = await (await request.get(u)).text(); expect(t, u).not.toMatch(/secret_enc|secret_fp|password|"token"|DATABASE_URL|UNIT_SECRET_KEY|SESSION_SECRET/i); }
  });
  test("bad ids are rejected and not reflected", async ({ request }) => {
    const r = await request.get("/api/p/%3Cscript%3Ealert(1)%3C%2Fscript%3E"); expect(r.status()).toBe(400); expect(await r.text()).not.toContain("<script>");
    expect((await request.get("/b/%3Cscript%3E")).status()).toBe(404);
  });
  test("security headers are set", async ({ request }) => { const h = (await request.get("/")).headers(); expect(h["x-content-type-options"]).toBe("nosniff"); expect(h["x-frame-options"]).toBe("DENY"); expect(h["content-security-policy"]).toContain("frame-ancestors 'none'"); });
});
