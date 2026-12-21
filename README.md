# Rubelle — Strawberry Slow Melt (React)

The scroll-driven, keyed-video landing page, as a React + TypeScript app (Vite).
It renders and behaves the same as the single-file `index.html` one folder up.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the build
```

## Structure

```
src/
  config.ts            Assets, copy, timing curves. Change this file to make the page for another item.
  styles.css           Styles (ported 1:1 from the HTML version)
  App.tsx              Renders the page once and starts the engine
  components/
    Chrome.tsx         Nav, section rail, plus mark, chat button, side indicator
    Sections.tsx       Hero, Band, Cream, Cake (pinned), pinned overlays
  engine/
    scrollStory.ts     Smooth wheel scroll, stage placement, clip timing, every scroll-linked style
    keyer.ts           WebGL chroma-green keyer with frame cross-fade
    frameCache.ts      Captures each clip's frames as JPEG blobs; LRU of decoded bitmaps
    cutout.ts          Poster frame and the keyed item cut-out
    reveal.ts          Load entrance and scroll reveals
    math.ts            clamp, ramp, piecewise-linear maps
  assets/fonts/        Bodoni Moda and Inter (variable woff2)
```

The engine updates the canvas and styles through refs in a single animation loop, so
scrolling never re-renders React. That keeps it as smooth as the plain HTML version.

## Pages

| Route | What's there |
|---|---|
| `/` | The scroll story. The hero arrows and dots slide through 5 flavours. |
| `/story` | How it's made, plus each flavour (`/story#mango` etc. — the hero's Read More lands here) |
| `/menu` | Tabs: Cakes, Plated, Drinks, Toppings (`?tab=drinks`) |
| `/shop` | Tabs and a bag (kept in localStorage). "Request this order" pre-fills Contact. |
| `/subscribe` | Plan tabs (`?plan=gift`) and a signup form |
| `/contact` | Message form and FAQ (the chat bubble opens this) |

The burger opens the full-screen site menu.

### Forms (Netlify Forms)
Contact (which also carries bag orders) and Subscribe post to Netlify Forms via `src/netlifyForm.ts`.
The hidden forms in `index.html` let Netlify's deploy scan find them — keep their field names in sync with the pages.
Submissions appear under Netlify → Forms. Under `npm run dev` nothing is sent; the payload is logged to the console instead.
`public/_redirects` makes these routes work on Netlify after a refresh.
