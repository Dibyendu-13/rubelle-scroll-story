// Test server: a throwaway MongoDB on port 27027, then `next start` pointed at it.
import { spawn } from "node:child_process";
import { MongoMemoryServer } from "mongodb-memory-server";

const mongo = await MongoMemoryServer.create({ instance: { port: 27027, ip: "127.0.0.1" } });
const next = spawn("npx", ["next", "start", "-p", "3100"], {
  stdio: "inherit",
  env: { ...process.env, MONGODB_URL: mongo.getUri(), MONGODB_DB: "rubelle_e2e", NEXT_TELEMETRY_DISABLED: "1" },
});
const stop = async () => {
  next.kill("SIGTERM");
  await mongo.stop();
  process.exit(0);
};
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
next.on("exit", async (code) => {
  await mongo.stop();
  process.exit(code ?? 0);
});
