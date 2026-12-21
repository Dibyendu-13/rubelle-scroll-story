import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { POST as postMessage } from "@/app/api/messages/route";
import { POST as postOrder } from "@/app/api/orders/route";
import { POST as postSubscription } from "@/app/api/subscriptions/route";
import { post, resetAppClient, startTestDb } from "../support/db";

let t: Awaited<ReturnType<typeof startTestDb>>;
beforeAll(async () => {
  t = await startTestDb();
});
afterAll(async () => {
  await t.stop();
});
beforeEach(async () => {
  await t.clear();
});

const json = async (res: Response) => ({ status: res.status, body: (await res.json()) as Record<string, unknown> });
const customer = { name: "Asha Rao", email: "asha@example.com", phone: "+91 98765 43210" };

describe("POST /api/orders", () => {
  it("saves a pickup order with server prices and an order number", async () => {
    const r = await json(await postOrder(post({ ...customer, fulfilment: "pickup", items: [{ id: "s-slice", qty: 2 }, { id: "a-coulis", qty: 1 }] })));
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ ok: true, total: 1190 });
    expect(r.body.orderNo).toMatch(/^RB-[2-9A-HJ-NP-Z]{6}$/);
    const doc = await t.db.collection("orders").findOne({ orderNo: r.body.orderNo });
    expect(doc).toMatchObject({
      name: "Asha Rao",
      email: "asha@example.com",
      phone: "+91 98765 43210",
      fulfilment: "pickup",
      address: "",
      total: 1190,
      currency: "INR",
      status: "new",
      paid: false,
      lines: [
        { id: "s-slice", qty: 2, price: 420, subtotal: 840 },
        { id: "a-coulis", qty: 1, price: 350, subtotal: 350 },
      ],
    });
    expect(doc!.createdAt).toBeInstanceOf(Date);
  });

  it("saves a delivery order with its address and note", async () => {
    const r = await json(
      await postOrder(post({ ...customer, fulfilment: "delivery", address: "12 Park Street, Kolkata 700016", note: "Ring twice", items: [{ id: "g-five", qty: 1 }] })),
    );
    expect(r.status).toBe(201);
    expect(await t.db.collection("orders").findOne({ orderNo: r.body.orderNo })).toMatchObject({
      fulfilment: "delivery",
      address: "12 Park Street, Kolkata 700016",
      note: "Ring twice",
      total: 2200,
    });
  });

  it("charges catalog prices even when the browser sends its own", async () => {
    const r = await json(await postOrder(post({ ...customer, total: 1, items: [{ id: "s-whole", qty: 1, price: 1, subtotal: 1 }] })));
    expect(r.body.total).toBe(2400);
    expect((await t.db.collection("orders").findOne({}))!.total).toBe(2400);
  });

  it("gives every order its own number", async () => {
    const nos = new Set<unknown>();
    for (let i = 0; i < 15; i++) nos.add((await json(await postOrder(post({ ...customer, items: [{ id: "a-card", qty: 1 }] })))).body.orderNo);
    expect(nos.size).toBe(15);
  });

  it.each([
    ["no name", { name: "" }, "Enter your name."],
    ["bad email", { email: "asha" }, "Enter a valid email address, like name@example.com."],
    ["bad mobile", { phone: "12345" }, "Enter a 10-digit mobile number, like 98765 43210."],
    ["delivery without address", { fulfilment: "delivery", address: "" }, "Enter the full delivery address."],
    ["empty bag", { items: [] }, "Your bag is empty."],
    ["unknown item", { items: [{ id: "free-cake", qty: 1 }] }, "Your bag has an item we no longer sell. Remove it and try again."],
    ["zero quantity", { items: [{ id: "s-slice", qty: 0 }] }, "Each item needs a quantity of at least 1."],
    ["too many", { items: [{ id: "s-slice", qty: 21 }] }, "For more than 20 of one item, write to us for a custom order."],
  ])("rejects %s with 422 and saves nothing", async (_, change, error) => {
    const r = await json(await postOrder(post({ ...customer, items: [{ id: "s-slice", qty: 1 }], ...change })));
    expect(r).toEqual({ status: 422, body: { error } });
    expect(await t.db.collection("orders").countDocuments()).toBe(0);
  });
});

describe("POST /api/messages", () => {
  it("saves a message", async () => {
    const r = await json(await postMessage(post({ name: "Asha", email: "asha@example.com", topic: "custom", message: "Pistachio cake for 12?" })));
    expect(r.status).toBe(201);
    expect(await t.db.collection("messages").findOne({})).toMatchObject({
      name: "Asha",
      email: "asha@example.com",
      topic: "custom",
      message: "Pistachio cake for 12?",
      status: "new",
    });
  });
  it("rejects a message that is too short", async () => {
    const r = await json(await postMessage(post({ name: "Asha", email: "asha@example.com", message: "hi" })));
    expect(r.status).toBe(422);
    expect(await t.db.collection("messages").countDocuments()).toBe(0);
  });
});

describe("POST /api/subscriptions", () => {
  it.each([
    ["monthly", "Monthly", "₹1,999 a month"],
    ["fortnightly", "Fortnightly", "₹3,699 a month"],
    ["gift", "Gift, 3 months", "₹5,499 once"],
  ])("saves the %s plan with its label and price", async (plan, planLabel, planPrice) => {
    const r = await json(await postSubscription(post({ name: "Asha", email: "asha@example.com", plan })));
    expect(r.status).toBe(201);
    expect(await t.db.collection("subscriptions").findOne({})).toMatchObject({ plan, planLabel, planPrice, status: "active" });
  });
  it("rejects an unknown plan", async () => {
    expect((await postSubscription(post({ name: "Asha", email: "asha@example.com", plan: "free" }))).status).toBe(422);
  });
});

describe("every route", () => {
  const routes = [
    ["orders", postOrder, "orders"],
    ["messages", postMessage, "messages"],
    ["subscriptions", postSubscription, "subscriptions"],
  ] as const;

  it.each(routes)("%s: rejects a body that isn't JSON", async (_, handler) => {
    expect((await handler(post(null, "not json"))).status).toBe(400);
  });
  it.each(routes)("%s: rejects an oversized body", async (_, handler) => {
    expect((await handler(post({ name: "x".repeat(25_000) }))).status).toBe(413);
  });
  it.each(routes)("%s: pretends to accept spam bots but saves nothing", async (_, handler, coll) => {
    const r = await handler(
      post({ company: "Spam Inc", ...customer, message: "buy followers now", plan: "gift", items: [{ id: "s-slice", qty: 1 }] }),
    );
    expect(r.status).toBe(200);
    expect(await t.db.collection(coll).countDocuments()).toBe(0);
  });

  it.each(routes)("%s: says the database isn't connected when MONGODB_URL is missing", async (_, handler) => {
    const saved = process.env.MONGODB_URL;
    delete process.env.MONGODB_URL;
    resetAppClient();
    try {
      const r = await json(await handler(post({ ...customer, message: "hello there", plan: "gift", items: [{ id: "s-slice", qty: 1 }] })));
      expect(r).toEqual({ status: 503, body: { error: "We can't take this right now: the site isn't connected to its database yet." } });
    } finally {
      process.env.MONGODB_URL = saved;
      resetAppClient();
    }
  });

  it("answers 500 when the database can't be reached, then recovers", async () => {
    const saved = process.env.MONGODB_URL;
    process.env.MONGODB_URL = "mongodb://127.0.0.1:1/?serverSelectionTimeoutMS=500";
    resetAppClient();
    try {
      const r = await json(await postMessage(post({ name: "Asha", email: "asha@example.com", message: "hello there" })));
      expect(r).toEqual({ status: 500, body: { error: "We couldn't save that just now. Try again in a minute." } });
    } finally {
      process.env.MONGODB_URL = saved;
    }
    // The failed connection isn't cached: with the right URL the next request works.
    expect((await postMessage(post({ name: "Asha", email: "asha@example.com", message: "hello again" }))).status).toBe(201);
  });
});
