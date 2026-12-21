/**
 * Validation shared by the forms (instant feedback) and the API routes (the real check).
 * Each validator returns the cleaned value or an error message for the visitor.
 */
import { PLANS, SHOP, type Item } from "@/catalog";

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
/** Indian mobile numbers: 10 digits starting 6–9, optional +91 / 0 prefix. */
export const phoneOk = (v: string) => /^(?:\+?91|0)?[6-9]\d{9}$/.test(v.replace(/[\s-]/g, ""));

export const TOPICS = ["question", "order", "custom", "other"] as const;

export interface MessageIn {
  name: string;
  email: string;
  topic: (typeof TOPICS)[number];
  message: string;
}
export function checkMessage(b: Record<string, unknown>): Result<MessageIn> {
  const name = str(b.name, 80);
  const email = str(b.email, 120).toLowerCase();
  const topic = TOPICS.find((t) => t === b.topic) ?? "question";
  const message = str(b.message, 2000);
  if (!name) return fail("Enter your name.");
  if (!emailOk(email)) return fail("Enter a valid email address, like name@example.com.");
  if (message.length < 5) return fail("Write a message so we know how to help.");
  return { ok: true, value: { name, email, topic, message } };
}

export interface SubscriptionIn {
  name: string;
  email: string;
  plan: string;
}
export function checkSubscription(b: Record<string, unknown>): Result<SubscriptionIn> {
  const name = str(b.name, 80);
  const email = str(b.email, 120).toLowerCase();
  const plan = PLANS.find((p) => p.id === b.plan)?.id;
  if (!name) return fail("Enter your name.");
  if (!emailOk(email)) return fail("Enter a valid email address, like name@example.com.");
  if (!plan) return fail("Choose a plan.");
  return { ok: true, value: { name, email, plan } };
}

const ITEMS = new Map<string, Item>(SHOP.flatMap((t) => t.items).map((i) => [i.id, i]));
export const MAX_QTY = 20;

export interface OrderIn {
  name: string;
  email: string;
  phone: string;
  fulfilment: "pickup" | "delivery";
  address: string;
  note: string;
  lines: { id: string; name: string; price: number; qty: number; subtotal: number }[];
  total: number;
}
/** Prices come from the catalog, never from the browser. */
export function checkOrder(b: Record<string, unknown>): Result<OrderIn> {
  const name = str(b.name, 80);
  const email = str(b.email, 120).toLowerCase();
  const phone = str(b.phone, 20);
  const fulfilment = b.fulfilment === "delivery" ? "delivery" : "pickup";
  const address = str(b.address, 400);
  const note = str(b.note, 500);
  if (!name) return fail("Enter your name.");
  if (!emailOk(email)) return fail("Enter a valid email address, like name@example.com.");
  if (!phoneOk(phone)) return fail("Enter a 10-digit mobile number, like 98765 43210.");
  if (fulfilment === "delivery" && address.length < 10) return fail("Enter the full delivery address.");

  const raw = Array.isArray(b.items) ? (b.items as unknown[]).slice(0, 50) : [];
  const merged = new Map<string, number>();
  for (const r of raw) {
    const { id, qty } = (r ?? {}) as { id?: unknown; qty?: unknown };
    if (typeof id !== "string" || !ITEMS.has(id)) return fail("Your bag has an item we no longer sell. Remove it and try again.");
    const n = Number(qty);
    if (!Number.isInteger(n) || n < 1) return fail("Each item needs a quantity of at least 1.");
    merged.set(id, (merged.get(id) ?? 0) + n);
  }
  if (merged.size === 0) return fail("Your bag is empty.");
  if ([...merged.values()].some((q) => q > MAX_QTY)) return fail(`For more than ${MAX_QTY} of one item, write to us for a custom order.`);
  const lines = [...merged].map(([id, qty]) => {
    const it = ITEMS.get(id)!;
    return { id, name: it.name, price: it.price, qty, subtotal: it.price * qty };
  });
  const total = lines.reduce((n, l) => n + l.subtotal, 0);
  return { ok: true, value: { name, email, phone, fulfilment, address: fulfilment === "delivery" ? address : "", note, lines, total } };
}
