import { bagCount, expect, fillBag, formError, test } from "./fixtures";

test.describe("checkout", () => {
  test("an empty bag sends you to the shop", async ({ page }) => {
    await page.goto("/checkout");
    await expect(page.getByRole("heading", { name: "Your bag is empty" })).toBeVisible();
    await page.getByRole("link", { name: "Go to the shop" }).click();
    await expect(page).toHaveURL("/shop");
  });

  test("the bag's Checkout button opens checkout with the order summary", async ({ page }) => {
    await fillBag(page, [{ name: "Half shortcake", qty: 1 }]);
    await page.getByRole("link", { name: "Checkout" }).click();
    await expect(page).toHaveURL("/checkout");
    await expect(page.locator(".pg-summary")).toContainText("1 × Half shortcake");
    await expect(page.getByRole("button", { name: /Place order/ })).toHaveText("Place order · ₹1,250");
  });

  test("explains each missing or wrong field, and saves nothing until it's right", async ({ page, db }) => {
    await fillBag(page, [{ name: "Shortcake slice", qty: 1 }]);
    await page.goto("/checkout");
    const place = page.getByRole("button", { name: /Place order/ });
    await place.click();
    await expect(formError(page)).toHaveText("Enter your name.");
    await page.getByLabel("Name").fill("Asha Rao");
    await place.click();
    await expect(formError(page)).toHaveText("Enter a valid email address, like name@example.com.");
    await page.getByLabel("Email").fill("asha@example");
    await place.click();
    await expect(formError(page)).toHaveText("Enter a valid email address, like name@example.com.");
    await page.getByLabel("Email").fill("asha@example.com");
    await place.click();
    await expect(formError(page)).toHaveText("Enter a 10-digit mobile number, like 98765 43210.");
    await page.getByLabel("Mobile").fill("12345");
    await place.click();
    await expect(formError(page)).toHaveText("Enter a 10-digit mobile number, like 98765 43210.");
    await page.getByLabel("Mobile").fill("98765 43210");
    await page.getByLabel("Deliver to me").check();
    await place.click();
    await expect(formError(page)).toHaveText("Enter the full delivery address.");
    expect(await db.collection("orders").countDocuments()).toBe(0);
  });

  test("places a pickup order: receipt, empty bag, and the order in MongoDB", async ({ page, db }) => {
    await fillBag(page, [
      { name: "Shortcake slice", qty: 2 },
      { tab: "Gift boxes", name: "The Slow Melt box", qty: 1 },
    ]);
    await page.goto("/checkout");
    await page.getByLabel("Name").fill("Asha Rao");
    await page.getByLabel("Email").fill("Asha@Example.com");
    await page.getByLabel("Mobile").fill("+91 98765 43210");
    await page.getByRole("button", { name: "Place order · ₹1,990" }).click();

    const receipt = page.locator(".pg-receipt");
    await expect(receipt).toContainText("Order placed");
    const orderNo = (await receipt.locator(".pg-receipt-no").innerText()).trim();
    expect(orderNo).toMatch(/^RB-[A-Z0-9]{6}$/);
    await expect(receipt).toContainText("₹1,990");
    await expect(receipt).toContainText("a pickup time");
    await expect(receipt).toContainText("Payment is taken on pickup.");
    await expect(bagCount(page)).toHaveText("0");

    const order = await db.collection("orders").findOne({ orderNo });
    expect(order).toMatchObject({
      name: "Asha Rao",
      email: "asha@example.com",
      phone: "+91 98765 43210",
      fulfilment: "pickup",
      address: "",
      total: 1990,
      status: "new",
      paid: false,
      lines: [
        { id: "s-slice", qty: 2, subtotal: 840 },
        { id: "g-melt", qty: 1, subtotal: 1150 },
      ],
    });
    // Reloading shows an empty bag, not the old order.
    await page.reload();
    await expect(page.getByRole("heading", { name: "Your bag is empty" })).toBeVisible();
  });

  test("places a delivery order with the address and note", async ({ page, db }) => {
    await fillBag(page, [{ tab: "Gift boxes", name: "Celebration box", qty: 1 }]);
    await page.goto("/checkout");
    await page.getByLabel("Name").fill("Asha Rao");
    await page.getByLabel("Email").fill("asha@example.com");
    await page.getByLabel("Mobile").fill("09876543210");
    await page.getByLabel("Deliver to me").check();
    await page.getByLabel("Delivery address").fill("12 Park Street, Kolkata 700016");
    await page.getByLabel(/Note for the kitchen/).fill("Card: Happy birthday, Ma");
    await page.getByRole("button", { name: /Place order/ }).click();
    await expect(page.locator(".pg-receipt")).toContainText("the delivery time");
    await expect(page.locator(".pg-receipt")).toContainText("Payment is taken on delivery.");
    expect(await db.collection("orders").findOne({})).toMatchObject({
      fulfilment: "delivery",
      address: "12 Park Street, Kolkata 700016",
      note: "Card: Happy birthday, Ma",
      total: 2750,
    });
  });

  test("switching back to pickup hides the address and doesn't save it", async ({ page, db }) => {
    await fillBag(page, [{ name: "Shortcake slice", qty: 1 }]);
    await page.goto("/checkout");
    await page.getByLabel("Deliver to me").check();
    await page.getByLabel("Delivery address").fill("12 Park Street, Kolkata 700016");
    await page.getByLabel("Pick up from the kitchen").check();
    await expect(page.getByLabel("Delivery address")).toHaveCount(0);
    await page.getByLabel("Name").fill("Asha Rao");
    await page.getByLabel("Email").fill("asha@example.com");
    await page.getByLabel("Mobile").fill("9876543210");
    await page.getByRole("button", { name: /Place order/ }).click();
    await expect(page.locator(".pg-receipt")).toContainText("Order placed");
    expect(await db.collection("orders").findOne({})).toMatchObject({ fulfilment: "pickup", address: "" });
  });

  test("shows the server's message and keeps the bag when saving fails", async ({ page }) => {
    await fillBag(page, [{ name: "Shortcake slice", qty: 1 }]);
    await page.route("**/api/orders", (r) =>
      r.fulfill({ status: 503, json: { error: "We can't take this right now: the site isn't connected to its database yet." } }),
    );
    await page.goto("/checkout");
    await page.getByLabel("Name").fill("Asha Rao");
    await page.getByLabel("Email").fill("asha@example.com");
    await page.getByLabel("Mobile").fill("9876543210");
    await page.getByRole("button", { name: /Place order/ }).click();
    await expect(formError(page)).toHaveText("We can't take this right now: the site isn't connected to its database yet.");
    await expect(bagCount(page)).toHaveText("1");
    await expect(page.getByLabel("Name")).toHaveValue("Asha Rao"); // nothing to retype
  });

  test("doesn't claim an order when the connection drops while sending", async ({ page }) => {
    await fillBag(page, [{ name: "Shortcake slice", qty: 1 }]);
    await page.goto("/checkout");
    await page.route("**/api/orders", (r) => r.abort("internetdisconnected"));
    await page.getByLabel("Name").fill("Asha Rao");
    await page.getByLabel("Email").fill("asha@example.com");
    await page.getByLabel("Mobile").fill("9876543210");
    await page.getByRole("button", { name: /Place order/ }).click();
    await expect(formError(page)).toContainText("we can't confirm your order");
    await expect(page.locator(".pg-receipt")).toHaveCount(0);
    await expect(bagCount(page)).toHaveText("1");
  });

  test("can't be sent twice while the first send is still going", async ({ page, db }) => {
    await fillBag(page, [{ name: "Shortcake slice", qty: 1 }]);
    await page.goto("/checkout");
    await page.route("**/api/orders", async (r) => {
      await new Promise((res) => setTimeout(res, 1200));
      await r.continue();
    });
    await page.getByLabel("Name").fill("Asha Rao");
    await page.getByLabel("Email").fill("asha@example.com");
    await page.getByLabel("Mobile").fill("9876543210");
    const place = page.getByRole("button", { name: /Place order/ });
    await place.click();
    await expect(page.getByRole("button", { name: "Placing order…" })).toBeDisabled();
    await expect(page.locator(".pg-receipt")).toContainText("Order placed");
    expect(await db.collection("orders").countDocuments()).toBe(1);
  });
});

test.describe("contact", () => {
  test("checks the fields, then saves the message", async ({ page, db }) => {
    await page.goto("/contact");
    const send = page.getByRole("button", { name: "Send message" });
    await send.click();
    await expect(formError(page)).toHaveText("Enter your name.");
    await page.getByLabel("Name").fill("Asha Rao");
    await page.getByLabel("Email").fill("nope");
    await send.click();
    await expect(formError(page)).toHaveText("Enter a valid email address, like name@example.com.");
    await page.getByLabel("Email").fill("asha@example.com");
    await send.click();
    await expect(formError(page)).toHaveText("Write a message so we know how to help.");
    expect(await db.collection("messages").countDocuments()).toBe(0);

    await page.getByLabel("Topic").selectOption("custom");
    await page.getByLabel("Message").fill("Can you do a pistachio cake for 12 people?");
    await send.click();
    await expect(page.getByRole("status")).toContainText("Message received.");
    await expect(page.getByRole("status")).toContainText("asha@example.com");
    expect(await db.collection("messages").findOne({})).toMatchObject({
      name: "Asha Rao",
      email: "asha@example.com",
      topic: "custom",
      message: "Can you do a pistachio cake for 12 people?",
    });

    await page.getByRole("button", { name: "Send another message" }).click();
    await expect(send).toBeVisible();
  });

  test("shows the error when saving fails", async ({ page }) => {
    await page.route("**/api/messages", (r) => r.fulfill({ status: 500, json: { error: "We couldn't save that just now. Try again in a minute." } }));
    await page.goto("/contact");
    await page.getByLabel("Name").fill("Asha Rao");
    await page.getByLabel("Email").fill("asha@example.com");
    await page.getByLabel("Message").fill("Hello there, a question");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(formError(page)).toHaveText("We couldn't save that just now. Try again in a minute.");
  });

  test("FAQ answers open and close", async ({ page }) => {
    await page.goto("/contact");
    const q = page.locator("details", { hasText: "Do you deliver?" });
    await q.locator("summary").click();
    await expect(q).toHaveAttribute("open", "");
    await q.locator("summary").click();
    await expect(q).not.toHaveAttribute("open", "");
  });
});

test.describe("subscribe", () => {
  for (const [tab, plan, label] of [
    ["Monthly", "monthly", "Monthly"],
    ["Fortnightly", "fortnightly", "Fortnightly"],
    ["Gift, 3 months", "gift", "Gift, 3 months"],
  ] as const) {
    test(`saves the ${tab} plan`, async ({ page, db }) => {
      await page.goto("/subscribe");
      await page.getByRole("tab", { name: tab }).click();
      await page.getByLabel("Name").fill("Asha Rao");
      await page.getByLabel("Email").fill("asha@example.com");
      await page.locator("form button[type=submit]").click();
      await expect(page.getByRole("status")).toContainText("You're subscribed.");
      expect(await db.collection("subscriptions").findOne({})).toMatchObject({ plan, planLabel: label, email: "asha@example.com" });
    });
  }

  test("checks name and email first", async ({ page, db }) => {
    await page.goto("/subscribe");
    await page.locator("form button[type=submit]").click();
    await expect(formError(page)).toHaveText("Enter your name.");
    await page.getByLabel("Name").fill("Asha");
    await page.getByLabel("Email").fill("bad");
    await page.locator("form button[type=submit]").click();
    await expect(formError(page)).toHaveText("Enter a valid email address, like name@example.com.");
    expect(await db.collection("subscriptions").countDocuments()).toBe(0);
  });
});

test("spam bots that fill the hidden field are ignored", async ({ page, db }) => {
  await page.goto("/contact");
  await page.getByLabel("Name").fill("Bot");
  await page.getByLabel("Email").fill("bot@example.com");
  await page.getByLabel("Message").fill("Buy cheap followers now");
  await page.locator("input[name=company]").fill("Spam Inc", { force: true });
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("status")).toContainText("Message received."); // the bot learns nothing
  expect(await db.collection("messages").countDocuments()).toBe(0);
});
