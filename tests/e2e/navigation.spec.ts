import { expect, openMenu, test } from "./fixtures";

const PAGES = [
  { label: "Home", path: "/", title: "Rubelle — Strawberry Slow Melt" },
  { label: "Our story", path: "/story", title: "Our story — Rubelle" },
  { label: "Menu", path: "/menu", title: "Menu — Rubelle" },
  { label: "Shop", path: "/shop", title: "Shop — Rubelle" },
  { label: "Subscribe", path: "/subscribe", title: "Subscribe — Rubelle" },
  { label: "Contact", path: "/contact", title: "Contact — Rubelle" },
];

test.describe("site menu", () => {
  for (const p of PAGES) {
    test(`"${p.label}" opens ${p.path} and closes the menu`, async ({ page }) => {
      await page.goto(p.path === "/contact" ? "/menu" : "/contact");
      await openMenu(page);
      await page.getByRole("dialog").getByRole("link", { name: p.label, exact: false }).first().click();
      await expect(page).toHaveURL(p.path);
      await expect(page).toHaveTitle(p.title);
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });
  }

  test("marks the current page and previews each link", async ({ page }) => {
    await page.goto("/menu");
    await openMenu(page);
    const menu = page.getByRole("dialog");
    await expect(menu.locator("[aria-current=page]")).toHaveText(/Menu/);
    await expect(menu.locator(".mp")).toHaveAttribute("data-page", "/menu");
    for (const p of PAGES) {
      await menu.getByRole("link", { name: p.label }).first().hover();
      await expect(menu.locator(".mp")).toHaveAttribute("data-page", p.path);
    }
  });

  test("closes with Escape, the close button, and a click on the current page", async ({ page }) => {
    await page.goto("/story");
    await openMenu(page);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await openMenu(page);
    await page.getByRole("button", { name: "Close menu" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await openMenu(page);
    await page.getByRole("dialog").locator("[aria-current=page]").click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page).toHaveURL("/story");
  });

  test("scrolls through the pages with the wheel and arrow keys, and Enter opens one", async ({ page }) => {
    await page.goto("/story");
    await openMenu(page);
    const middle = page.locator('.site-menu li[data-dist="0"] a');
    const preview = page.locator(".site-menu .mp");
    await expect(middle).toHaveText(/Our story/);
    await page.mouse.move(1000, 690); // over the menu but not on a page name, so hover doesn't pick one
    await page.mouse.wheel(0, 100);
    await expect(middle).toHaveText("Menu");
    await expect(preview).toHaveAttribute("data-page", "/menu");
    await page.waitForTimeout(250);
    await page.mouse.wheel(0, 100);
    await expect(middle).toHaveText("Shop");
    await expect(preview).toHaveAttribute("data-page", "/shop"); // not whatever slid under the still pointer
    await page.keyboard.press("ArrowDown");
    await expect(middle).toHaveText("Subscribe");
    await page.keyboard.press("End");
    await expect(middle).toHaveText("Contact");
    await page.keyboard.press("ArrowDown"); // stops at the end
    await expect(middle).toHaveText("Contact");
    await page.keyboard.press("Home");
    await expect(middle).toHaveText(/Home/);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(middle).toHaveText("Menu");
    await expect(middle).toBeFocused();
    const box = await middle.boundingBox();
    const vh = page.viewportSize()!.height;
    expect(Math.abs(box!.y + box!.height / 2 - vh / 2)).toBeLessThan(vh * 0.2); // near the middle
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/menu");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await page.evaluate(() => scrollY)).toBe(0); // the page behind never scrolled
  });

  test("hovering a page selects it, so only one page is ever highlighted", async ({ page }) => {
    await page.goto("/story");
    await openMenu(page);
    const menu = page.getByRole("dialog");
    const selected = menu.locator('li[data-dist="0"] a');
    for (const name of ["Shop", "Home", "Contact"]) {
      const link = menu.locator("nav a", { hasText: name });
      const before = await link.boundingBox();
      await link.hover();
      await expect(selected).toHaveCount(1);
      await expect(selected).toHaveText(new RegExp(name));
      await expect(menu.locator(".mp")).toHaveAttribute("data-page", name === "Home" ? "/" : `/${name.toLowerCase()}`);
      const after = await link.boundingBox();
      // The page may scroll a little to come fully into view, but never out from under the pointer.
      const pointerY = before!.y + before!.height / 2;
      expect(pointerY).toBeGreaterThan(after!.y);
      expect(pointerY).toBeLessThan(after!.y + after!.height);
    }
    // The marker glides to the selected page and sits beside it.
    await expect
      .poll(async () => {
        const m = (await menu.locator(".site-menu-rail i").boundingBox())!;
        const t = (await selected.boundingBox())!;
        return m.y >= t.y - 2 && m.y + m.height <= t.y + t.height + 2;
      })
      .toBe(true);
    await menu.locator("nav a", { hasText: "Contact" }).click();
    await expect(page).toHaveURL("/contact");
  });

  test("shows every page when they all fit, wherever the selection is", async ({ page }) => {
    for (const start of ["/", "/contact"]) {
      await page.goto(start);
      await openMenu(page);
      for (const a of await page.locator(".site-menu nav a").all()) await expect(a).toBeInViewport({ ratio: 0.9 });
      await page.keyboard.press("Escape");
    }
  });

  test("on a short screen the list scrolls to reach every page", async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 360 });
    await page.goto("/story");
    await openMenu(page);
    await page.mouse.move(200, 180);
    for (let i = 0; i < 5; i++) {
      await page.mouse.wheel(0, 100);
      await page.waitForTimeout(200);
    }
    const contact = page.locator(".site-menu nav a", { hasText: "Contact" });
    await expect(contact).toBeInViewport({ ratio: 0.9 });
    await contact.click();
    await expect(page).toHaveURL("/contact");
  });

  test("keeps keyboard focus inside while open", async ({ page }) => {
    await page.goto("/story");
    await openMenu(page);
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => !!document.activeElement?.closest(".site-menu"))).toBe(true);
    }
  });
});

test.describe("header, chat button and footer", () => {
  test("brand, Subscribe, Bag and chat go to the right pages", async ({ page }) => {
    await page.goto("/menu");
    await page.getByRole("link", { name: "SUBSCRIBE", exact: true }).click();
    await expect(page).toHaveURL("/subscribe");
    await page.getByRole("link", { name: /^Bag/ }).click();
    await expect(page).toHaveURL("/shop#bag");
    await page.getByRole("link", { name: "Contact us" }).click();
    await expect(page).toHaveURL("/contact");
    await page.getByRole("link", { name: "Rubelle home" }).click();
    await expect(page).toHaveURL("/");
  });

  for (const p of PAGES) {
    test(`footer link "${p.label}" works`, async ({ page }) => {
      await page.goto(p.path === "/story" ? "/menu" : "/story");
      await page.getByRole("navigation", { name: "Footer" }).getByRole("link", { name: p.label }).click();
      await expect(page).toHaveURL(p.path);
    });
  }
});

test.describe("home", () => {
  test("arrows and dots slide through the five flavours", async ({ page }) => {
    await page.goto("/");
    const label = page.locator(".hero-copy .label");
    const dots = page.locator(".dots button");
    await expect(dots).toHaveCount(5);
    await expect(label).toContainText("STRAWBERRY");
    await page.getByRole("button", { name: "Next flavour" }).click();
    await expect(label).toContainText("DARK CHOCOLATE");
    await expect(dots.nth(1)).toHaveClass(/on/);
    await page.getByRole("button", { name: "Show Pistachio" }).click();
    await expect(label).toContainText("PISTACHIO");
    await page.getByRole("button", { name: "Next flavour" }).click();
    await page.getByRole("button", { name: "Next flavour" }).click();
    await expect(label).toContainText("STRAWBERRY"); // wraps round
    await page.getByRole("button", { name: "Previous flavour" }).click();
    await expect(label).toContainText("BLUEBERRY"); // and backwards
  });

  test("Read More opens that flavour on the story page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Show Mango" }).click();
    await page.getByRole("link", { name: "Read More" }).click();
    await expect(page).toHaveURL("/story#mango");
    await expect(page.locator("#mango")).toBeInViewport();
  });

  test("the pinned Shop button opens the shop", async ({ page }) => {
    await page.goto("/");
    const cta = page.getByRole("link", { name: "SHOP SHORTCAKE" });
    const opacity = () => cta.evaluate((el) => Number(getComputedStyle(el.closest(".cta")!).opacity));
    expect(await opacity()).toBeLessThan(0.1); // hidden until the cake section
    await page.evaluate(() => window.scrollTo(0, 4.1 * innerHeight));
    await expect.poll(opacity, { timeout: 10_000 }).toBeGreaterThan(0.9);
    await cta.click();
    await expect(page).toHaveURL("/shop");
  });
});

test.describe("other pages", () => {
  test("story page buttons", async ({ page }) => {
    await page.goto("/story");
    await page.getByRole("link", { name: "See the menu" }).click();
    await expect(page).toHaveURL("/menu");
    await page.goto("/story");
    await page.getByRole("link", { name: "Order a shortcake" }).click();
    await expect(page).toHaveURL("/shop");
    await page.goto("/story");
    await page.getByRole("link", { name: "Find it on the menu" }).first().click();
    await expect(page).toHaveURL("/menu?tab=cakes");
  });

  test("unknown addresses show the 404 page with a way back", async ({ page }) => {
    const res = await page.goto("/no-such-page");
    expect(res?.status()).toBe(404);
    await expect(page).toHaveTitle("Page not found — Rubelle");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("NOTHING POURED HERE");
    await page.getByRole("link", { name: "Back to the story" }).click();
    await expect(page).toHaveURL("/");
  });
});
