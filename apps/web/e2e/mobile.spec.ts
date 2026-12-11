import { expect, test } from "@playwright/test";
for (const path of ["/", "/live", "/b/PWI-A-0042", "/p/PWI-A-0041", "/market", "/ops", "/correct", "/proofs"]) {
  test(`mobile: no horizontal overflow on ${path}`, async ({ page }) => {
    await page.goto(path); await page.waitForTimeout(2500);
    const w = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, i: window.innerWidth }));
    expect(w.s, `${path} scrollWidth ${w.s} > ${w.i}`).toBeLessThanOrEqual(w.i + 1);
  });
}
test("mobile: menu opens and the tour starts", async ({ page }) => {
  await page.goto("/"); await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("link", { name: /Start the judge tour/ }).last()).toBeVisible();
});
