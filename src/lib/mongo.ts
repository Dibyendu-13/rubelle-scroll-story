import "server-only";
import { MongoClient, type Db } from "mongodb";

/**
 * One MongoClient per server process (and per Netlify function instance), reused across requests.
 * Reads MONGODB_URL (MONGODB_URI also accepted) and MONGODB_DB (default "rubelle").
 */
const g = globalThis as unknown as { __rubelleMongo?: Promise<MongoClient> };

export class DbNotConfigured extends Error {}

export async function getDb(): Promise<Db> {
  const url = process.env.MONGODB_URL ?? process.env.MONGODB_URI;
  if (!url) throw new DbNotConfigured("MONGODB_URL is not set");
  g.__rubelleMongo ??= new MongoClient(url, { serverSelectionTimeoutMS: 8000, appName: "rubelle-site" })
    .connect()
    .catch((err: unknown) => {
      g.__rubelleMongo = undefined; // let the next request retry
      throw err;
    });
  const client = await g.__rubelleMongo;
  return client.db(process.env.MONGODB_DB || "rubelle");
}
