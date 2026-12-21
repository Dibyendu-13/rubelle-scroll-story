import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The scroll engine mutates the DOM through refs; StrictMode's double effects would start it twice in dev.
  reactStrictMode: false,
};

export default nextConfig;
