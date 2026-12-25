# Rubelle — Strawberry Slow Melt (Next.js)

The scroll-driven strawberry story plus a small shop, built with Next.js (App Router).
Orders, contact messages and subscriptions are saved to MongoDB through the site's own API routes,
so the database URL never reaches the browser.

## Run it locally

```bash
npm install
cp .env.example .env   # then put your real MongoDB URL in .env
npm run dev            # http://localhost:3000
```

`.env` needs:

| Variable | What it is |
|---|---|
| `MONGODB_URL` | Your MongoDB connection string (Atlas: Connect → Drivers). `MONGODB_URI` also works. |
| `MONGODB_DB` | Optional database name. Default `rubelle`. |

`.env` is git-ignored. Never commit it.

## Pages

| Route | What's there |
|---|---|
| `/` | The scroll story. Hero arrows and dots slide through 5 flavours. |
| `/story` | How it's made, and each flavour (`/story#mango`) |
| `/menu` | Tabs: Cakes, Plated, Drinks, Toppings (`?tab=drinks`) |
| `/shop` | Tabs and a bag (kept in the browser) |
| `/checkout` | Name, email, mobile, pickup or delivery → places the order |
| `/subscribe` | Plan tabs (`?plan=gift`) and signup |
| `/contact` | Message form and FAQ |

## Where the data goes

| API route | Collection | Saved |
|---|---|---|
| `POST /api/orders` | `orders` | order number (e.g. `RB-7K3Q9P`), customer, pickup/delivery, address, note, line items, total, `status: "new"`, `paid: false` |
| `POST /api/messages` | `messages` | name, email, topic, message |
| `POST /api/subscriptions` | `subscriptions` | name, email, plan |

Every route re-checks the input on the server (`src/lib/validate.ts`). Order prices and totals are
worked out from `src/catalog.ts` on the server, never taken from the browser. A hidden field catches
simple spam bots. Nothing is charged online: payment is on pickup or delivery.

View the data in MongoDB Atlas → Browse Collections.

## Deploy on Netlify

1. In Atlas → Network Access, allow `0.0.0.0/0` (Netlify's servers don't have fixed IPs).
2. In Netlify → Project configuration → Environment variables, add `MONGODB_URL` (and `MONGODB_DB` if you use one).
3. Push. `netlify.toml` tells Netlify to build it as a Next.js site.

## Structure

```
src/app/            routes, layout, API routes (app/api/*/route.ts)
src/views/          page content (client components)
src/components/     nav, rail, the scroll-story sections
src/engine/         the WebGL chroma key, frame cache and scroll engine
src/ui/             menu, tabs, bag, layout pieces
src/lib/            MongoDB client, validation, API helpers
src/catalog.ts      flavours, menu, shop items, plans, prices
```

## Offline and install (PWA)

The site can be installed, and its pages open without a connection after one visit.

- **`src/app/manifest.ts`** names the app and its icons (`public/icons/`).
- **`public/sw.js`** is the service worker. Pages are network first with a saved copy as backup; build files, fonts and the hero still use the saved copy first. It never handles orders or other API calls.
- **`src/pwa/RegisterServiceWorker.tsx`** registers `/sw.js?v=<build>`. Each deploy has a new id, so it gets a new cache and the old one is deleted once the old tabs are closed.
- **Checkout** shows "No order has been placed" and turns the button off while offline. If the connection drops while sending, it says the order can't be confirmed.
- Unsaved addresses show `/offline`. The scroll videos aren't saved, so offline the home page keeps its still image.

The worker runs only in production builds. To try it: `npm run build && npm start`, open the site, then DevTools → Network → Offline and reload.

## Tests

Neither suite touches your real database: each starts a throwaway MongoDB (downloaded once by `mongodb-memory-server`).

```bash
npx playwright install chromium   # once, for the browser tests
npm test                          # validation + API routes (Vitest), ~10 s
npm run test:e2e                  # builds, then clicks through the site (Playwright), ~1 min
npm run test:all                  # both
```

| Suite | Covers |
|---|---|
| `tests/unit/validate.test.ts` | Every validation rule: emails, Indian mobiles, plans, quantities, limits, unknown items, browser-sent prices ignored |
| `tests/api/routes.test.ts` | All three API routes against a real MongoDB: what's saved, every 422 error, bad JSON, oversized bodies, spam honeypot, missing `MONGODB_URL` (503), database down (500) and recovery |
| `tests/e2e/navigation.spec.ts` | Every menu, header, footer and chat link; current-page mark and previews; Escape/close/focus trap; hero slider and Read More; pinned Shop button; story buttons; 404 |
| `tests/e2e/tabs.spec.ts` | Menu, shop and plan tabs: click, keyboard, links to a tab, unknown tab fallback |
| `tests/e2e/shop.spec.ts` | Add, change, remove, empty; totals; bag kept across reloads; stale or broken saved bags |
| `tests/e2e/forms.spec.ts` | Checkout (empty bag, every error, pickup, delivery, switching back, server error, offline, double submit), contact, all three plans, spam bots — each checked in MongoDB |
| `tests/e2e/pwa.spec.ts` | Manifest and icon sizes; every page opens offline; links offline; unsaved pages; checkout offline and after reconnecting |
| `tests/e2e/mobile.spec.ts` | Every page fits a phone; menu and a full order on a phone |
