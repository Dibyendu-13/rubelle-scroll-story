import { bagCount, expect, fillBag, openMenu, test } from "./fixtures";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

for (const path of ["/", "/story", "/menu", "/shop", "/checkout", "/subscribe", "/contact"]) {
  test(`${path} fits a phone screen`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("load");
    // On phones an over-wide page makes the browser zoom out and widen innerWidth, so check against the real 390.
    const { inner, scroll } = await page.evaluate(() => ({ inner: innerWidth, scroll: document.documentElement.scrollWidth }));
    expect(inner).toBe(390);
    expect(scroll).toBeLessThanOrEqual(390);
  });
}

test("the subscription page fits a 320px phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/subscribe");
  await page.evaluate(() => document.fonts.ready);
  const { inner, scroll } = await page.evaluate(() => ({ inner: innerWidth, scroll: document.documentElement.scrollWidth }));
  expect(inner).toBe(320);
  expect(scroll).toBeLessThanOrEqual(320);
});

test("the menu and a full order work on a phone", async ({ page, db }) => {
  await page.goto("/story");
  await openMenu(page);
  await page.getByRole("dialog").getByRole("link", { name: "Shop" }).tap();
  await expect(page).toHaveURL("/shop");
  await fillBag(page, [{ name: "Shortcake slice", qty: 1 }]);
  await page.getByRole("link", { name: "Checkout" }).tap();
  await page.getByLabel("Name").fill("Asha Rao");
  await page.getByLabel("Email").fill("asha@example.com");
  await page.getByLabel("Mobile").fill("98765 43210");
  await page.getByRole("button", { name: /Place order/ }).tap();
  await expect(page.locator(".pg-receipt")).toContainText("Order placed");
  await expect(bagCount(page)).toHaveText("0");
  expect(await db.collection("orders").countDocuments()).toBe(1);
});
