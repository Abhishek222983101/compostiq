import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("landing: hero, live numbers and the judge tour", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("weighed, composted and proven");
  await expect(page.getByText("Sense. Correct. Estimate. Prove.")).toBeVisible();
  await page.getByRole("link", { name: /Start the judge tour/ }).first().click();
  await expect(page).toHaveURL(/\/live/);
  await expect(page.getByText("Live fleet", { exact: false }).first()).toBeVisible();
  await expect(page.getByText("Next", { exact: false }).first()).toBeVisible();
});

test("verify page: a good passport is intact", async ({ page }) => {
  await page.goto("/verify");
  await page.getByLabel("Batch code or passport JSON").fill("PWI-A-0041");
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page.getByText("Chain intact").first()).toBeVisible({ timeout: 20_000 });
});

test("passport: verify passes, break shows the exact event, restore passes again", async ({ page }) => {
  await page.goto("/p/GKP-B-0003");
  await expect(page.getByRole("heading", { name: "GKP-B-0003" })).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  await expect(page.getByText("CHAIN INTACT")).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: /Break the chain/ }).click();
  await expect(page.getByText("CHAIN BROKEN")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/breaks at event/)).toBeVisible();
  await page.getByRole("button", { name: "Restore" }).click();
  await expect(page.getByText("CHAIN INTACT")).toBeVisible({ timeout: 20_000 });
});

test("batch page labels the estimate and shows a dashed estimate card", async ({ page }) => {
  await page.goto("/b/PWI-A-0042");
  await expect(page.getByText("Estimate", { exact: true }).first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/An estimate is not a measurement/)).toBeVisible();
  await expect(page.getByText(/Ready for inspection in/)).toBeVisible();
});

test("a stage gate refuses: no Ready without a passed inspection", async ({ page, request }) => {
  const r = await request.post("/api/auth/login", { data: { role: "operator" } }); expect(r.ok()).toBeTruthy();
  const g = await request.post("/api/batches/PWI-C-0012/stage", { data: { to: "ready" } });
  expect(g.status()).toBe(409); expect((await g.json()).error).toMatch(/Stages go in order|Ready for harvest needs/);
  void page;
});

test("drill runs six steps and all pass (operator)", async ({ page, request }) => {
  await request.post("/api/auth/login", { data: { role: "operator" } });
  const state = await request.storageState(); await page.context().addCookies(state.cookies);
  await page.goto("/drill");
  await page.getByRole("button", { name: /Run the drill|Run it again/ }).click();
  await expect(page.getByText("6 of 6 steps passed")).toBeVisible({ timeout: 40_000 });
});

test("market lists graded compost with a verifiable passport", async ({ page }) => {
  await page.goto("/market");
  await expect(page.getByText(/Grade B/).first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/Not lab-certified/).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Verify now/ }).first()).toBeVisible();
});

test("proof wall opens real rows", async ({ page }) => {
  await page.goto("/proofs");
  await expect(page.getByText("lines with a proof that opens")).toBeVisible();
  await expect(page.getByText("D7").first()).toBeVisible();
});

test("private pages gate to sign-in", async ({ page }) => {
  await page.goto("/s/PWI"); await expect(page.getByText("Sign in first")).toBeVisible();
  await page.goto("/fleet"); await expect(page.getByText("Platform admin only")).toBeVisible();
});

test("keyboard: skip link and header reachable", async ({ page }) => {
  await page.goto("/"); await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
});

for (const path of ["/", "/live", "/b/PWI-A-0042", "/p/PWI-A-0041", "/proofs", "/market", "/drill", "/verify", "/roadmap"]) {
  test(`axe: no serious or critical issues on ${path}`, async ({ page }) => {
    await page.goto(path); await page.waitForTimeout(2500);
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const bad = r.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""));
    expect(bad.map((v) => `${v.id}: ${v.nodes.length} nodes (${v.nodes[0]?.target})`), path).toEqual([]);
  });
}
