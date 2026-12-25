import { expect, fillBag, test } from "./fixtures";
import type { Page } from "@playwright/test";

test.use({ serviceWorkers: "allow" });

/** Opens the site and waits until the service worker has saved the pages and controls this one. */
async function openSaved(page: Page, path = "/menu") {
  await page.goto(path);
  await page.waitForFunction(async () => {
    const reg = await navigator.serviceWorker.ready;
    return reg.active?.state === "activated" && !!navigator.serviceWorker.controller;
  }, undefined, { timeout: 30_000 });
}

test("has a manifest with installable icons", async ({ page, request }) => {
  await page.goto("/menu");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await (await request.get(href!)).json();
  expect(manifest).toMatchObject({ short_name: "Rubelle", start_url: "/", display: "standalone" });
  for (const icon of manifest.icons) {
    const res = await request.get(icon.src);
    expect(res.headers()["content-type"]).toContain("image/png");
    const png = await res.body();
    expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(icon.sizes);
  }
  expect(manifest.icons.map((i: { purpose: string }) => i.purpose)).toContain("maskable");
});

test("main pages open offline, even ones never visited", async ({ page, context }) => {
  await openSaved(page);
  await context.setOffline(true);
  for (const [path, text] of [
    ["/", "LET IT"],
    ["/story", ""],
    ["/menu?tab=drinks", ""],
    ["/shop", ""],
    ["/subscribe", ""],
    ["/contact", ""],
  ] as const) {
    await page.goto(path);
    await expect(page.locator("main"), path).toBeVisible();
    await expect(page.locator("main"), path).toContainText(text);
    await expect(page, path).not.toHaveTitle(/Offline/);
  }
  await page.goto("/menu?tab=drinks");
  await expect(page.getByRole("tab", { name: "Drinks" })).toHaveAttribute("aria-selected", "true");
});

test("links between pages work offline", async ({ page, context }) => {
  await openSaved(page);
  await context.setOffline(true);
  await page.getByRole("navigation", { name: "Footer" }).getByRole("link", { name: "Shop" }).click();
  await expect(page).toHaveURL(/\/shop$/);
  await expect(page.locator(".pg-product").first()).toBeVisible();
});

test("an unsaved page shows the offline page", async ({ page, context }) => {
  await openSaved(page);
  await context.setOffline(true);
  await page.goto("/nowhere");
  await expect(page.getByRole("heading", { name: "You're offline" })).toBeVisible();
});

test("checkout says no order was placed offline, then works after reconnecting", async ({ page, context, db }) => {
  await openSaved(page, "/shop");
  await fillBag(page, [{ name: "Shortcake slice", qty: 2 }]);
  await context.setOffline(true);
  await page.goto("/checkout");
  await page.getByLabel("Name").fill("Asha Rao");
  await page.getByLabel("Email").fill("asha@example.com");
  await page.getByLabel("Mobile").fill("9876543210");
  await expect(page.locator(".pg-offline")).toContainText("No order has been placed");
  await expect(page.getByRole("button", { name: "Reconnect to place the order" })).toBeDisabled();
  await page.getByLabel("Name").press("Enter"); // submitting from the keyboard sends nothing either
  await expect(page.locator(".pg-receipt")).toHaveCount(0);
  expect(await db.collection("orders").countDocuments()).toBe(0);

  await context.setOffline(false);
  await expect(page.locator(".pg-offline")).toHaveCount(0);
  await page.getByRole("button", { name: /Place order/ }).click();
  await expect(page.locator(".pg-receipt")).toContainText("Order placed");
  expect(await db.collection("orders").countDocuments()).toBe(1);
});
