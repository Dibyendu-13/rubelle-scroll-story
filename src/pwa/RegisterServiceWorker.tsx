"use client";

import { useEffect } from "react";
import { ASSETS } from "@/config";

/** Asks for the home page's hero still in both sizes, so the worker saves it for offline visits. */
async function saveHero() {
  const sw = navigator.serviceWorker;
  await sw.ready;
  if (!sw.controller) await new Promise((r) => sw.addEventListener("controllerchange", r, { once: true }));
  await Promise.allSettled([1440, 720].map((w) => fetch(ASSETS.still(w), { mode: "cors" })));
}

/** Registers /sw.js in production. The build id in the URL makes each deploy install a fresh worker. */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register(`/sw.js?v=${process.env.NEXT_PUBLIC_BUILD_ID}`, { scope: "/", updateViaCache: "none" })
      .then(saveHero)
      .catch((err) => console.warn("Offline mode is unavailable:", err));
  }, []);
  return null;
}
