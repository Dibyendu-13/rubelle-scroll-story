#!/usr/bin/env node
/**
 * Live check against the REAL database.
 *
 * Sends a real order (pickup and delivery), contact message and subscription through a running copy of
 * the site, reads each one back from MongoDB, and checks what was saved. Every record it makes uses the
 * email live-check@rubelle.test, so it is easy to spot and remove.
 *
 *   npm run test:live                                   # against http://localhost:3000 (run `npm run dev` first)
 *   npm run test:live -- https://strawberrycakes.netlify.app
 *   npm run test:live -- --clean                         # only delete the test records (no checks)
 *
 * Reads MONGODB_URL (and MONGODB_DB, default "rubelle") from the environment or .env.
 */
import { existsSync, readFileSync } from "node:fs";
import { MongoClient } from "mongodb";

const args = process.argv.slice(2);
const clean = args.includes("--clean");
const base = (args.find((a) => /^https?:\/\//.test(a)) ?? "http://localhost:3000").replace(/\/$/, "");
const EMAIL = "live-check@rubelle.test";

if (existsSync(".env")) {
  for (const line of readFileSync(".env", "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const url = process.env.MONGODB_URL ?? process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "rubelle";
if (!url) {
  console.error("MONGODB_URL isn't set (in .env or the environment).");
  process.exit(1);
}

let failures = 0;
const check = (ok, label, detail = "") => {
  console.log(`${ok ? "  ✓" : "  ✗"} ${label}${ok || !detail ? "" : `\n      ${detail}`}`);
  if (!ok) failures++;
};
const send = async (path, body) => {
  const res = await fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, body: await res.json().catch(() => ({})) };
};

const client = await MongoClient.connect(url, { serverSelectionTimeoutMS: 15000 });
const db = client.db(dbName);

if (clean) {
  const r = await Promise.all(["orders", "messages", "subscriptions"].map((c) => db.collection(c).deleteMany({ email: EMAIL })));
  const n = r.reduce((sum, x) => sum + x.deletedCount, 0);
  console.log(`Removed ${n} test record${n === 1 ? "" : "s"} (${EMAIL}) from database "${dbName}".`);
  await client.close();
  process.exit(0);
}

console.log(`Live check: site ${base} → database "${dbName}"\n`);
// Make sure the address really is this site before checking anything.
const probe = await send("/api/messages", {}).catch(() => ({ status: 0, body: {} }));
if (probe.status !== 422) {
  console.error(
    probe.status === 0
      ? `Nothing is answering at ${base}. Start the site with \`npm run dev\` (or pass the live address).`
      : `${base} answered ${probe.status} instead of the Rubelle API. Is another app using that port? Pass the right address, e.g.\n  npm run test:live -- http://localhost:3001`,
  );
  await client.close();
  process.exit(1);
}

const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");

try {
  console.log("Order (pickup)");
  const o1 = await send("/api/orders", {
    name: `Live check ${stamp}`, email: EMAIL, phone: "98765 43210", fulfilment: "pickup",
    note: "Automated live check, safe to delete", items: [{ id: "s-slice", qty: 2 }, { id: "a-card", qty: 1 }],
  });
  check(o1.status === 201, "site accepted it (201)", JSON.stringify(o1));
  const d1 = o1.body.orderNo && (await db.collection("orders").findOne({ orderNo: o1.body.orderNo }));
  check(!!d1, `saved in ${dbName}.orders as ${o1.body.orderNo}`);
  check(d1?.total === 920 && d1?.lines?.length === 2, "items and total (₹920) saved correctly", JSON.stringify(d1?.lines));
  check(d1?.status === "new" && d1?.paid === false && d1?.createdAt instanceof Date, "status, paid and createdAt set");

  console.log("Order (delivery, with a fake price sent from the browser)");
  const o2 = await send("/api/orders", {
    name: `Live check ${stamp}`, email: EMAIL, phone: "+91 98765 43210", fulfilment: "delivery",
    address: "12 Park Street, Kolkata 700016", total: 1, items: [{ id: "g-celebrate", qty: 1, price: 1 }],
  });
  check(o2.status === 201, "site accepted it (201)", JSON.stringify(o2));
  const d2 = o2.body.orderNo && (await db.collection("orders").findOne({ orderNo: o2.body.orderNo }));
  check(d2?.total === 2750, "charged the real price ₹2,750, not ₹1", `saved total: ${d2?.total}`);
  check(d2?.address === "12 Park Street, Kolkata 700016", "delivery address saved");

  console.log("Bad order");
  const before = await db.collection("orders").countDocuments({ email: EMAIL });
  const bad = await send("/api/orders", { name: "x", email: EMAIL, phone: "123", items: [{ id: "s-slice", qty: 1 }] });
  check(bad.status === 422 && /mobile/.test(bad.body.error ?? ""), "rejected with a clear message (422)", JSON.stringify(bad));
  check((await db.collection("orders").countDocuments({ email: EMAIL })) === before, "nothing saved");

  console.log("Contact message");
  const m = await send("/api/messages", { name: `Live check ${stamp}`, email: EMAIL, topic: "custom", message: "Automated live check, safe to delete" });
  check(m.status === 201, "site accepted it (201)", JSON.stringify(m));
  const dm = await db.collection("messages").findOne({ email: EMAIL, name: `Live check ${stamp}` });
  check(dm?.topic === "custom" && dm?.message?.startsWith("Automated"), `saved in ${dbName}.messages`);

  console.log("Subscription");
  const s = await send("/api/subscriptions", { name: `Live check ${stamp}`, email: EMAIL, plan: "gift" });
  check(s.status === 201, "site accepted it (201)", JSON.stringify(s));
  const ds = await db.collection("subscriptions").findOne({ email: EMAIL, name: `Live check ${stamp}` });
  check(ds?.planLabel === "Gift, 3 months" && ds?.planPrice === "₹5,499 once", `saved in ${dbName}.subscriptions with plan and price`);

  console.log("Spam bot");
  const spam = await send("/api/messages", { company: "Spam Inc", name: "bot", email: EMAIL, message: "buy followers" });
  check(spam.status === 200 && !(await db.collection("messages").findOne({ name: "bot", email: EMAIL })), "ignored and not saved");
} catch (e) {
  failures++;
  console.error(`\n  ✗ ${e.message}\n    Is the site running at ${base}?`);
} finally {
  console.log(`\nTest records kept: look for ${EMAIL} in ${dbName}.orders / messages / subscriptions.`);
  console.log("Remove them with: npm run test:live -- --clean");
  await client.close();
}
console.log(failures ? `\n${failures} check(s) failed.` : "\nAll live checks passed.");
process.exit(failures ? 1 : 0);
