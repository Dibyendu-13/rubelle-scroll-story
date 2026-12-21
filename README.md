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
