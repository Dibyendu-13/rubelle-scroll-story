import { PLANS } from "@/catalog";
import { handlePost } from "@/lib/handle";
import { getDb } from "@/lib/mongo";
import { checkSubscription } from "@/lib/validate";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return handlePost(req, checkSubscription, async (s) => {
    const plan = PLANS.find((p) => p.id === s.plan)!;
    const db = await getDb();
    const { insertedId } = await db.collection("subscriptions").insertOne({
      ...s,
      planLabel: plan.label,
      planPrice: plan.price,
      status: "active",
      createdAt: new Date(),
    });
    return { id: insertedId.toHexString() };
  });
}
