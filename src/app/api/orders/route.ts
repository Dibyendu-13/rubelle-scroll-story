import { randomInt } from "node:crypto";
import { handlePost } from "@/lib/handle";
import { getDb } from "@/lib/mongo";
import { checkOrder } from "@/lib/validate";

export const runtime = "nodejs";

/** Short code the customer can quote, e.g. RB-7K3Q9P. No 0/O or 1/I. */
const code = () => {
  const a = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  return "RB-" + Array.from({ length: 6 }, () => a[randomInt(a.length)]).join("");
};

export async function POST(req: Request) {
  return handlePost(req, checkOrder, async (o) => {
    const db = await getDb();
    const orderNo = code();
    await db.collection("orders").insertOne({ orderNo, ...o, currency: "INR", status: "new", paid: false, createdAt: new Date() });
    return { orderNo, total: o.total };
  });
}
