import type { MetadataRoute } from "next";

/** Served at /manifest.webmanifest; Next adds the <link rel="manifest"> to every page. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Rubelle — Strawberry Slow Melt",
    short_name: "Rubelle",
    description: "Strawberry shortcakes, plated desserts and gift boxes from the Rubelle kitchen.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#1e0708",
    theme_color: "#1e0708",
    lang: "en",
    categories: ["food", "shopping"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Shop", url: "/shop" },
      { name: "Menu", url: "/menu" },
    ],
  };
}
