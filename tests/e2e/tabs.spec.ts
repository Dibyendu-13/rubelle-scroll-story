import { expect, test } from "./fixtures";

const selected = (page: import("@playwright/test").Page) => page.locator("[role=tab][aria-selected=true]");

test.describe("menu tabs", () => {
  for (const [name, id, first] of [
    ["Cakes", "cakes", "Strawberry Shortcake"],
    ["Plated", "plated", "Slow Melt Sundae"],
    ["Drinks", "drinks", "Strawberry Milk"],
    ["Toppings", "toppings", "Extra coulis"],
  ] as const) {
    test(`${name} shows its own dishes and its own address`, async ({ page }) => {
      await page.goto("/menu");
      await page.getByRole("tab", { name }).click();
      await expect(page).toHaveURL(`/menu?tab=${id}`);
      await expect(selected(page)).toHaveText(name);
      await expect(page.getByRole("tabpanel").locator("h3").first()).toHaveText(first);
      await page.reload();
      await expect(selected(page)).toHaveText(name);
    });
  }

  test("works from the keyboard", async ({ page }) => {
    await page.goto("/menu");
    await page.getByRole("tab", { name: "Cakes" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(selected(page)).toHaveText("Plated");
    await page.keyboard.press("End");
    await expect(selected(page)).toHaveText("Toppings");
    await page.keyboard.press("ArrowRight");
    await expect(selected(page)).toHaveText("Cakes"); // wraps
    await page.keyboard.press("ArrowLeft");
    await expect(selected(page)).toHaveText("Toppings");
    await page.keyboard.press("Home");
    await expect(selected(page)).toHaveText("Cakes");
    await expect(page.getByRole("tab", { name: "Cakes" })).toBeFocused();
  });

  test("an unknown tab in the address falls back to the first", async ({ page }) => {
    await page.goto("/menu?tab=nonsense");
    await expect(selected(page)).toHaveText("Cakes");
  });
});

test("shop tabs each list their own products", async ({ page }) => {
  await page.goto("/shop");
  for (const [name, id, first] of [
    ["Shortcakes", "shortcakes", "Shortcake slice"],
    ["Gift boxes", "gifts", "The Slow Melt box"],
    ["Add-ons", "addons", "Coulis jar"],
  ] as const) {
    await page.getByRole("tab", { name }).click();
    await expect(page).toHaveURL(`/shop?tab=${id}`);
    await expect(page.locator(".pg-product h3").first()).toHaveText(first);
  }
});

test("subscribe plan tabs change the plan, price and button", async ({ page }) => {
  await page.goto("/subscribe");
  for (const [name, id, price] of [
    ["Monthly", "monthly", "₹1,999 a month"],
    ["Fortnightly", "fortnightly", "₹3,699 a month"],
    ["Gift, 3 months", "gift", "₹5,499 once"],
  ] as const) {
    await page.getByRole("tab", { name }).click();
    await expect(page).toHaveURL(`/subscribe?plan=${id}`);
    await expect(page.locator(".pg-plan-price")).toHaveText(price);
    await expect(page.locator("form button[type=submit]")).toHaveText(`Subscribe for ${price}`);
  }
});
