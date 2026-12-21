import { bagCount, expect, fillBag, test } from "./fixtures";

test("adding, changing and removing items updates the bag and total", async ({ page }) => {
  await page.goto("/shop");
  const bag = page.locator("#bag");
  await expect(bag).toContainText("Nothing here yet");
  await expect(bagCount(page)).toHaveText("0");

  const slice = page.locator(".pg-product", { hasText: "Shortcake slice" });
  await slice.getByRole("button", { name: "Add to bag" }).click();
  await expect(bagCount(page)).toHaveText("1");
  await slice.getByRole("button", { name: "Add one Shortcake slice" }).click();
  await slice.getByRole("button", { name: "Add one Shortcake slice" }).click();
  await expect(slice.getByRole("group")).toContainText("3");
  await expect(bag).toContainText("3 × Shortcake slice");
  await expect(bag.locator(".pg-bag-total")).toContainText("₹1,260");

  await page.getByRole("tab", { name: "Add-ons" }).click();
  await page.locator(".pg-product", { hasText: "Handwritten card" }).getByRole("button", { name: "Add to bag" }).click();
  await expect(bagCount(page)).toHaveText("4");
  await expect(bag.locator(".pg-bag-total")).toContainText("₹1,340");

  await page.getByRole("tab", { name: "Shortcakes" }).click();
  for (let i = 0; i < 3; i++) await slice.getByRole("button", { name: "Remove one Shortcake slice" }).click();
  await expect(slice.getByRole("button", { name: "Add to bag" })).toBeVisible(); // back to the Add button at zero
  await expect(bag).not.toContainText("Shortcake slice");
  await expect(bag.locator(".pg-bag-total")).toContainText("₹80");

  await page.getByRole("button", { name: "Empty the bag" }).click();
  await expect(bag).toContainText("Nothing here yet");
  await expect(bagCount(page)).toHaveText("0");
});

test("the bag survives a reload and moving between pages", async ({ page }) => {
  await fillBag(page, [{ name: "Whole shortcake", qty: 2 }]);
  await page.reload();
  await expect(bagCount(page)).toHaveText("2");
  await page.goto("/menu");
  await expect(bagCount(page)).toHaveText("2");
});

test("items no longer sold are dropped from a saved bag", async ({ page }) => {
  await page.goto("/shop");
  await page.evaluate(() => localStorage.setItem("rubelle-bag", JSON.stringify({ "s-slice": 1, "discontinued-cake": 4, "a-card": -2 })));
  await page.reload();
  await expect(bagCount(page)).toHaveText("1");
  await expect(page.locator("#bag")).toContainText("1 × Shortcake slice");
});

test("a broken saved bag doesn't break the page", async ({ page }) => {
  await page.goto("/shop");
  await page.evaluate(() => localStorage.setItem("rubelle-bag", "{not json"));
  await page.reload();
  await expect(bagCount(page)).toHaveText("0");
});
