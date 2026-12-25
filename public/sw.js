/*
 * Rubelle service worker. Registered as /sw.js?v=<build>, so every deploy installs a new one
 * with its own cache, and the old cache is deleted once the old tabs are closed.
 *
 * - Pages: network first, falling back to the saved copy, then to /offline.
 * - Build files, fonts, icons and the hero still: saved copy first (their URLs change when they do).
 * - Everything else is left alone: orders and other API calls, the scroll videos, Next's data requests.
 */
const PREFIX = "rubelle-";
const CACHE = PREFIX + (new URL(self.location.href).searchParams.get("v") || "dev");
const PAGES = ["/", "/story", "/menu", "/shop", "/checkout", "/subscribe", "/contact", "/offline"];
const FILES = [
  "/fonts/bodoni-moda-variable.woff2",
  "/fonts/inter-variable.woff2",
  "/favicon.svg",
  "/icons/icon-192.png",
];
const IMAGE_HOST = "images.higgs.ai";

const pathOf = (url) => url.pathname.replace(/\/+$/, "") || "/";

/** Saves a page together with the hashed scripts and styles its HTML points to. */
async function savePage(cache, path) {
  const res = await fetch(path, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${path} answered ${res.status}`);
  const html = await res.clone().text();
  const files = new Set(html.match(/\/_next\/static\/[^"'\\\s<>)?]+\.(?:js|css|woff2)/g) || []);
  await Promise.all([...files].map(async (f) => (await cache.match(f)) || cache.add(f)));
  await cache.put(path, res); // last, so a saved page always has its files
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(FILES);
      for (const path of PAGES) await savePage(cache, path);
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

async function page(event, url) {
  const cache = await caches.open(CACHE);
  try {
    return await fetch(event.request);
  } catch {
    // ignoreSearch: /menu?tab=drinks opens the saved /menu, and the page reads the tab itself.
    const saved = await cache.match(pathOf(url), { ignoreSearch: true, ignoreVary: true });
    return saved || (await cache.match("/offline", { ignoreVary: true })) || Response.error();
  }
}

async function file(event) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(event.request, { ignoreVary: true });
  if (saved) return saved;
  const res = await fetch(event.request);
  if (res.ok) event.waitUntil(cache.put(event.request, res.clone()));
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return; // never touch an order
  const url = new URL(request.url);
  const here = url.origin === self.location.origin;
  if (here && url.pathname.startsWith("/api/")) return;
  if (here && request.mode === "navigate") return event.respondWith(page(event, url));
  const isFile = here
    ? url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || FILES.includes(url.pathname)
    : url.hostname === IMAGE_HOST && request.mode === "cors";
  if (isFile) event.respondWith(file(event));
});
