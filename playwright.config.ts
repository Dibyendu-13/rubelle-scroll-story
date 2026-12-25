import { defineConfig } from "@playwright/test";

export const E2E_PORT = 3100;
export const E2E_DB_URL = "mongodb://127.0.0.1:27027";
export const E2E_DB_NAME = "rubelle_e2e";

// Optional overrides for unusual machines; normally `npx playwright install chromium` is all you need.
const executablePath = process.env.PW_CHROMIUM_PATH || undefined;
const proxy = process.env.PW_PROXY ? { server: process.env.PW_PROXY, bypass: "localhost,127.0.0.1" } : undefined;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1, // the tests share one database
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${E2E_PORT}`,
    viewport: { width: 1440, height: 900 },
    // page.route() can't see requests a service worker handles; pwa.spec.ts turns it back on.
    serviceWorkers: "block",
    trace: "retain-on-failure",
    launchOptions: { executablePath, proxy, args: ["--autoplay-policy=no-user-gesture-required"] },
  },
  webServer: {
    // Starts a throwaway MongoDB and `next start` against it. Run `npm run build` first (npm run test:e2e does).
    command: "node tests/e2e/server.mjs",
    url: `http://localhost:${E2E_PORT}`,
    timeout: 180_000,
    reuseExistingServer: false,
    stdout: "pipe",
  },
});
