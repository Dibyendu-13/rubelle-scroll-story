/**
 * Everything that describes this particular product page: assets, copy and the scroll
 * choreography. To build the same page for another item, change this file.
 */

const STILL_SRC =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261218_115658_f56b9fdb-2abf-43f5-bd03-04c269af288a.png";

export const ASSETS = {
  /** Video 1: strawberry melt → pour → cake forms. 1920×1080, 25 fps, 154 frames, on chroma green. */
  video1: {
    url: "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261219_024045_f0fa407b-052a-4711-8b6b-f4a0814440a9.mp4",
    frames: 154,
  },
  /** Video 2: the shortcake sliced, crumbs burst. 1920×1080, 25 fps, 106 frames. */
  video2: {
    url: "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261218_120414_6b08c7e4-e655-4af2-9840-86e98377dbe0.mp4",
    frames: 106,
  },
  /** The hero item on flat green, through the resizer. */
  still: (width: number) =>
    `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(STILL_SRC)}&w=${width}&q=85`,
  /** Poster: the still at 72.02% scale, centred on flat green, matches video 1's first frame. */
  posterScale: 0.7202,
  posterGreen: "#0CF714",
  /** Crop box of the item in the still, on a 1440-wide scale: x, y, w, h. */
  cutoutBox: [140, 66, 640, 654] as const,
} as const;

export const COPY = {
  brand: "RUBELLE",
  tagline: "— Strawberry Slow Melt",
  subscribe: "SUBSCRIBE",
  hero: {
    label: "Section 1 — ",
    labelBold: "STRAWBERRY",
    title: ["LET IT", "POUR"],
    body: ["Ripe strawberries, slowly transformed into", "a rich, velvety coulis of pure indulgence."],
    button: "Read More",
  },
  band: ["Ruby. Velvety.", "Absolutely", "unreasonably luscious."],
  cream: {
    label: "Section 2 — ",
    labelBold: "CREAM",
    title: "CREAM",
    body: ["Silky whipped cream meets warm,", "strawberry coulis and a tender sponge,", "building the perfect harmony."],
    giantWord: "RAPTURE",
  },
  pinned: { label: "Section 3 —", title: "SHORTCAKE." },
  cta: { title: "POUR INTO IT.", button: "SHOP SHORTCAKE" },
} as const;

/* ---------- Scroll choreography, in viewport heights of scroll ---------- */

export const FPS = 25;
export const CREAM_TOP = 1.58;
export const CAKE_TOP = 2.77;
export const PIN_LEN = 1.3;
export const P_MAX = 1.17;

/** Scroll (viewport heights) → video 1 time (seconds). */
export const V1_MAP: [number, number][] = [
  [0, 0], [0.12, 1.0], [0.33, 1.85], [0.98, 2.4], [1.25, 3.0], [1.6, 3.62], [1.735, 3.75], [2.77, 6.12],
];
/** Pinned progress → video 2 time (seconds). */
export const V2_MAP: [number, number][] = [[0, 0], [0.32, 0.8], [0.8, 2.6], [1, 4.2]];

/** Still states used under prefers-reduced-motion. */
export const REDUCED = {
  v1: (s: number) => (s < 0.98 ? 0 : s < 2.0 ? 2.6 : 6.12),
  v2: (p: number) => (p > 0.9 ? 4.2 : 0),
};

/** Idle sway of the hero item, about its centre in the frame. */
export const SWAY = { degrees: 8, periodMs: 4400, pivotX: 0.37, pivotY: 0.487 };

/** Phones: horizontal focus (fraction of frame width) as video 1 plays; video 2 is centred. */
export const portraitFocus = (isV2: boolean, t: number) =>
  isV2 ? 0.5 : t < 2.0 ? 0.36 : t < 2.6 ? 0.36 + ((t - 2.0) / 0.6) * 0.14 : 0.5;
