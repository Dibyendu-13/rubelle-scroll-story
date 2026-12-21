import { test as base, expect, type Page } from "@playwright/test";
import { MongoClient, type Db } from "mongodb";
import { E2E_DB_NAME, E2E_DB_URL } from "../../playwright.config";

/** `db` is the same MongoDB the site writes to; it is emptied before each test. */
export const test = base.extend<{ db: Db }, { client: MongoClient }>({
  client: [
    async ({}, use) => {
      const client = await MongoClient.connect(E2E_DB_URL);
      await use(client);
      await client.close();
    },
    { scope: "worker" },
  ],
  db: async ({ client }, use) => {
    const db = client.db(E2E_DB_NAME);
    await Promise.all(["orders", "messages", "subscriptions"].map((c) => db.collection(c).deleteMany({})));
    await use(db);
  },
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await use(page);
    expect(errors, "uncaught errors in the page").toEqual([]);
  },
});
export { expect };

/** Form error, not Next's hidden route announcer (which also has role=alert). */
export const formError = (page: Page) => page.locator(".pg-error");
export const bagCount = (page: Page) => page.locator(".nav-bag-n");

export async function openMenu(page: Page) {
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("dialog", { name: "Site menu" })).toBeVisible();
}

/** Puts items in the bag through the shop UI. */
export async function fillBag(page: Page, picks: { tab?: string; name: string; qty: number }[]) {
  await page.goto("/shop");
  for (const p of picks) {
    if (p.tab) await page.getByRole("tab", { name: p.tab }).click();
    const row = page.locator(".pg-product", { hasText: p.name });
    await row.getByRole("button", { name: "Add to bag" }).click();
    for (let i = 1; i < p.qty; i++) await row.getByRole("button", { name: `Add one ${p.name}` }).click();
  }
}
