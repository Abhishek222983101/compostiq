import { describe, expect, it, beforeAll } from "vitest";
import { DEMO_USERS, readSession, signSession, ROLES } from "../src/lib/session";

beforeAll(() => { process.env.SESSION_SECRET = process.env.SESSION_SECRET ?? "x".repeat(40); });
describe("signed role cookie", () => {
  it("round-trips for every role", async () => { for (const r of ROLES) { const s = await readSession(await signSession(DEMO_USERS[r])); expect(s?.role).toBe(r); } });
  it("rejects a flipped signature byte", async () => { const t = await signSession(DEMO_USERS.operator); const bad = t.slice(0, -2) + (t.endsWith("AA") ? "BB" : "AA"); expect(await readSession(bad)).toBeNull(); });
  it("rejects an edited body (role escalation)", async () => {
    const t = await signSession(DEMO_USERS.operator); const [body, sig] = t.split(".");
    const j = JSON.parse(atob(body!.replace(/-/g, "+").replace(/_/g, "/"))); j.role = "platform_admin";
    const forged = btoa(JSON.stringify(j)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") + "." + sig;
    expect(await readSession(forged)).toBeNull();
  });
  it("rejects expired, empty, malformed and over-long tokens", async () => {
    expect(await readSession(await signSession(DEMO_USERS.buyer, 60, Date.now() - 3600_000))).toBeNull();
    for (const t of [undefined, null, "", "a", "a.b.c", "....", "x".repeat(5000)]) expect(await readSession(t as string)).toBeNull();
  });
  it("is bound to the secret", async () => { const t = await signSession(DEMO_USERS.operator); process.env.SESSION_SECRET = "y".repeat(40); expect(await readSession(t)).toBeNull(); });
});
