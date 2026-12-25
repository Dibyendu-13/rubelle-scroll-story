import type { NextConfig } from "next";

/** Netlify sets COMMIT_REF; elsewhere each build gets its own id. Used to version the service worker. */
const buildId = process.env.COMMIT_REF?.slice(0, 12) ?? Date.now().toString(36);

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_ID: buildId },
  // The scroll engine mutates the DOM through refs; StrictMode's double effects would start it twice in dev.
  reactStrictMode: false,
};

export default nextConfig;
