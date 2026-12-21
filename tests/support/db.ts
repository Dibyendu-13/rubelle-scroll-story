import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient, type Db } from "mongodb";

/** A throwaway MongoDB for one test file. Points the app at it through MONGODB_URL. */
export async function startTestDb() {
  const server = await MongoMemoryServer.create();
  const url = server.getUri();
  process.env.MONGODB_URL = url;
  process.env.MONGODB_DB = "rubelle_test";
  resetAppClient();
  const client = await MongoClient.connect(url);
  const db: Db = client.db("rubelle_test");
  return {
    db,
    clear: () => Promise.all(["orders", "messages", "subscriptions"].map((c) => db.collection(c).deleteMany({}))),
    stop: async () => {
      resetAppClient();
      await client.close();
      await server.stop();
    },
  };
}

/** Drops the app's cached MongoClient so the next request reconnects with the current env. */
export function resetAppClient() {
  (globalThis as { __rubelleMongo?: unknown }).__rubelleMongo = undefined;
}

export const post = (body: unknown, raw?: string) =>
  new Request("http://localhost/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: raw ?? JSON.stringify(body),
  });
