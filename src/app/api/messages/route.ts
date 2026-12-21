import { handlePost } from "@/lib/handle";
import { getDb } from "@/lib/mongo";
import { checkMessage } from "@/lib/validate";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return handlePost(req, checkMessage, async (m) => {
    const db = await getDb();
    const { insertedId } = await db.collection("messages").insertOne({ ...m, status: "new", createdAt: new Date() });
    return { id: insertedId.toHexString() };
  });
}
