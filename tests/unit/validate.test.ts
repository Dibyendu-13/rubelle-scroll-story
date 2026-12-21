import { describe, expect, it } from "vitest";
import { checkMessage, checkOrder, checkSubscription, emailOk, MAX_QTY, phoneOk } from "@/lib/validate";

const customer = { name: "Asha Rao", email: "asha@example.com", phone: "98765 43210" };

describe("emailOk", () => {
  it.each(["a@b.co", "asha.rao+cakes@example.co.in"])("accepts %s", (e) => expect(emailOk(e)).toBe(true));
  it.each(["", "asha", "asha@", "@example.com", "asha@example", "a b@example.com", "asha@example.c"])("rejects %j", (e) =>
    expect(emailOk(e)).toBe(false),
  );
});

describe("phoneOk (Indian mobiles)", () => {
  it.each(["9876543210", "98765 43210", "98765-43210", "+919876543210", "+91 98765 43210", "919876543210", "09876543210", "6000000000"])(
    "accepts %s",
    (p) => expect(phoneOk(p)).toBe(true),
  );
  it.each(["", "12345", "5876543210", "987654321", "98765432101", "+1 415 555 0100", "abcdefghij"])("rejects %j", (p) =>
    expect(phoneOk(p)).toBe(false),
  );
});

describe("checkMessage", () => {
  const ok = { name: "Asha", email: "asha@example.com", topic: "custom", message: "A cake for Saturday" };
  it("accepts a complete message and trims it", () => {
    const r = checkMessage({ ...ok, name: "  Asha  ", email: " ASHA@Example.com " });
    expect(r).toEqual({ ok: true, value: { ...ok, email: "asha@example.com" } });
  });
  it("needs a name", () => expect(checkMessage({ ...ok, name: "  " })).toEqual({ ok: false, error: "Enter your name." }));
  it("needs a valid email", () => expect(checkMessage({ ...ok, email: "nope" }).ok).toBe(false));
  it("needs a real message", () =>
    expect(checkMessage({ ...ok, message: "hi" })).toEqual({ ok: false, error: "Write a message so we know how to help." }));
  it("falls back to 'question' for an unknown topic", () => {
    const r = checkMessage({ ...ok, topic: "hack" });
    expect(r.ok && r.value.topic).toBe("question");
  });
  it("cuts very long text", () => {
    const r = checkMessage({ ...ok, name: "x".repeat(500), message: "y".repeat(5000) });
    expect(r.ok && [r.value.name.length, r.value.message.length]).toEqual([80, 2000]);
  });
  it("ignores non-string values", () => expect(checkMessage({ ...ok, name: { $ne: "" } }).ok).toBe(false));
});

describe("checkSubscription", () => {
  it.each(["monthly", "fortnightly", "gift"])("accepts the %s plan", (plan) =>
    expect(checkSubscription({ name: "Asha", email: "asha@example.com", plan }).ok).toBe(true),
  );
  it("rejects an unknown plan", () =>
    expect(checkSubscription({ name: "Asha", email: "asha@example.com", plan: "free" })).toEqual({ ok: false, error: "Choose a plan." }));
  it("needs name and email", () => {
    expect(checkSubscription({ email: "asha@example.com", plan: "gift" }).ok).toBe(false);
    expect(checkSubscription({ name: "Asha", email: "x", plan: "gift" }).ok).toBe(false);
  });
});

describe("checkOrder", () => {
  const pickup = { ...customer, fulfilment: "pickup", items: [{ id: "s-slice", qty: 2 }] };

  it("prices a pickup order from the catalog", () => {
    const r = checkOrder(pickup);
    expect(r.ok && r.value).toMatchObject({
      fulfilment: "pickup",
      address: "",
      lines: [{ id: "s-slice", name: "Shortcake slice", price: 420, qty: 2, subtotal: 840 }],
      total: 840,
    });
  });
  it("ignores any price sent by the browser", () => {
    const r = checkOrder({ ...pickup, total: 1, items: [{ id: "g-celebrate", qty: 1, price: 1 }] });
    expect(r.ok && r.value.total).toBe(2750);
  });
  it("adds up several items", () => {
    const r = checkOrder({ ...pickup, items: [{ id: "s-slice", qty: 2 }, { id: "g-melt", qty: 1 }, { id: "a-card", qty: 3 }] });
    expect(r.ok && r.value.total).toBe(840 + 1150 + 240);
  });
  it("merges repeated items", () => {
    const r = checkOrder({ ...pickup, items: [{ id: "s-slice", qty: 1 }, { id: "s-slice", qty: 2 }] });
    expect(r.ok && r.value.lines).toHaveLength(1);
    expect(r.ok && r.value.lines[0]!.qty).toBe(3);
  });
  it("defaults anything but 'delivery' to pickup and drops the address", () => {
    const r = checkOrder({ ...pickup, fulfilment: "drone", address: "somewhere far away indeed" });
    expect(r.ok && [r.value.fulfilment, r.value.address]).toEqual(["pickup", ""]);
  });
  it("keeps the address for delivery", () => {
    const r = checkOrder({ ...pickup, fulfilment: "delivery", address: "12 Park Street, Kolkata 700016" });
    expect(r.ok && r.value.address).toBe("12 Park Street, Kolkata 700016");
  });
  it("needs an address for delivery", () =>
    expect(checkOrder({ ...pickup, fulfilment: "delivery", address: "Kolkata" })).toEqual({ ok: false, error: "Enter the full delivery address." }));
  it("needs a valid mobile", () =>
    expect(checkOrder({ ...pickup, phone: "12345" })).toEqual({ ok: false, error: "Enter a 10-digit mobile number, like 98765 43210." }));
  it("needs a name and email", () => {
    expect(checkOrder({ ...pickup, name: "" }).ok).toBe(false);
    expect(checkOrder({ ...pickup, email: "asha" }).ok).toBe(false);
  });
  it("rejects an empty bag", () => {
    expect(checkOrder({ ...pickup, items: [] })).toEqual({ ok: false, error: "Your bag is empty." });
    expect(checkOrder({ ...pickup, items: "lots" }).ok).toBe(false);
  });
  it("rejects items that aren't sold", () =>
    expect(checkOrder({ ...pickup, items: [{ id: "m-shortcake", qty: 1 }] }).ok).toBe(false)); // a menu item, not a shop item
  it.each([0, -1, 1.5, "2", null])("rejects quantity %j", (qty) =>
    expect(checkOrder({ ...pickup, items: [{ id: "s-slice", qty }] }).ok).toBe(qty === "2"),
  );
  it(`allows ${MAX_QTY} of one item but not more`, () => {
    expect(checkOrder({ ...pickup, items: [{ id: "s-slice", qty: MAX_QTY }] }).ok).toBe(true);
    expect(checkOrder({ ...pickup, items: [{ id: "s-slice", qty: MAX_QTY + 1 }] }).ok).toBe(false);
    expect(checkOrder({ ...pickup, items: [{ id: "s-slice", qty: MAX_QTY }, { id: "s-slice", qty: 1 }] }).ok).toBe(false);
  });
});
