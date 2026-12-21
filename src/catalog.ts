/**
 * Site content beyond the scroll story: hero flavour slides, the menu, the shop and
 * subscription plans. Prices are in rupees. Rubelle is a fictional brand.
 */

export interface Flavour {
  id: string;
  name: string;
  /** Hero headline, two lines. */
  title: [string, string];
  /** Hero copy, two lines. */
  body: [string, string];
  /** A longer paragraph for the Story page. */
  story: string;
  /** Swatch colours: highlight, base, shadow. */
  swatch: [string, string, string];
}

export const FLAVOURS: Flavour[] = [
  {
    id: "strawberry",
    name: "Strawberry",
    title: ["LET IT", "POUR"],
    body: ["Ripe strawberries, slowly transformed into", "a rich, velvety coulis of pure indulgence."],
    story:
      "Our signature. Ripe strawberries are warmed for hours until they collapse into a glossy ruby coulis, then poured over whipped cream and a tender vanilla sponge.",
    swatch: ["#ff7a72", "#d1222c", "#6a0810"],
  },
  {
    id: "chocolate",
    name: "Dark Chocolate",
    title: ["SLOW", "DARK"],
    body: ["Seventy-percent cacao, melted low and slow", "into a glossy pour over warm sponge."],
    story:
      "Single-origin seventy-percent cacao, melted gently so it never seizes, then poured warm over chocolate sponge and finished with a few flakes of salt.",
    swatch: ["#9a6448", "#4a2414", "#1c0c06"],
  },
  {
    id: "mango",
    name: "Mango",
    title: ["GOLDEN", "HOUR"],
    body: ["Alphonso mango, cooked down to a bright", "pulp that sets over vanilla cream."],
    story:
      "Alphonso mangoes at their sweetest, cooked down into a bright golden pulp that sets in a soft layer over vanilla cream. Only in season.",
    swatch: ["#ffd27a", "#f0a21c", "#9a5a06"],
  },
  {
    id: "pistachio",
    name: "Pistachio",
    title: ["QUIET", "GREEN"],
    body: ["Roasted pistachio, stone-ground into", "a silky paste folded through cream."],
    story:
      "Pistachios roasted lightly and stone-ground into a silky paste, folded through whipped cream and scattered with a crumb of the same nuts.",
    swatch: ["#c9e39a", "#86a94a", "#3e5620"],
  },
  {
    id: "blueberry",
    name: "Blueberry",
    title: ["DEEP", "BLUE"],
    body: ["Wild blueberries, simmered into an inky", "compote with a squeeze of lemon."],
    story:
      "Wild blueberries simmered into an inky compote with a squeeze of lemon, layered with lemon chantilly so every bite is bright as well as deep.",
    swatch: ["#8c8fe0", "#3b3f9e", "#16184a"],
  },
];

export interface Item {
  id: string;
  name: string;
  desc: string;
  price: number;
  unit?: string;
}

export interface Tab<T> {
  id: string;
  label: string;
  items: T[];
}

export const MENU: Tab<Item>[] = [
  {
    id: "cakes",
    label: "Cakes",
    items: [
      { id: "m-shortcake", name: "Strawberry Shortcake", desc: "Vanilla sponge, whipped cream, warm strawberry coulis.", price: 420, unit: "slice" },
      { id: "m-dark", name: "Dark Chocolate Pour", desc: "Seventy-percent cacao poured over chocolate sponge, sea salt.", price: 460, unit: "slice" },
      { id: "m-mango", name: "Mango Golden Hour", desc: "Alphonso pulp set over vanilla cream. In season only.", price: 440, unit: "slice" },
      { id: "m-pistachio", name: "Pistachio Cream", desc: "Stone-ground pistachio folded through cream, nut crumb.", price: 480, unit: "slice" },
      { id: "m-blueberry", name: "Blueberry Deep", desc: "Wild blueberry compote, lemon chantilly, sponge.", price: 450, unit: "slice" },
    ],
  },
  {
    id: "plated",
    label: "Plated",
    items: [
      { id: "m-sundae", name: "Slow Melt Sundae", desc: "Vanilla ice cream, coulis poured at the table, shortbread.", price: 380 },
      { id: "m-pavlova", name: "Coulis Pavlova", desc: "Crisp meringue, cream, strawberries, ruby coulis.", price: 360 },
      { id: "m-custard", name: "Warm Sponge & Custard", desc: "Steamed vanilla sponge with vanilla bean custard.", price: 340 },
      { id: "m-tart", name: "Strawberry Tart", desc: "Butter pastry, crème pâtissière, glazed strawberries.", price: 320 },
    ],
  },
  {
    id: "drinks",
    label: "Drinks",
    items: [
      { id: "m-milk", name: "Strawberry Milk", desc: "Cold milk shaken with our coulis.", price: 220 },
      { id: "m-coldbrew", name: "Ruby Cold Brew", desc: "Cold brew coffee over a layer of strawberry syrup.", price: 240 },
      { id: "m-hotchoc", name: "Hot Chocolate", desc: "Seventy-percent cacao, whole milk, a little cream.", price: 260 },
      { id: "m-soda", name: "Lemon & Berry Soda", desc: "Sparkling water, lemon, crushed berries.", price: 180 },
    ],
  },
  {
    id: "toppings",
    label: "Toppings",
    items: [
      { id: "m-coulis", name: "Extra coulis", desc: "A second pour of warm strawberry coulis.", price: 60 },
      { id: "m-cream", name: "Whipped cream", desc: "Lightly sweetened, whipped to order.", price: 50 },
      { id: "m-crumb", name: "Pistachio crumb", desc: "Roasted pistachios, crushed.", price: 70 },
      { id: "m-shards", name: "Dark chocolate shards", desc: "Thin shards of seventy-percent cacao.", price: 80 },
      { id: "m-berries", name: "Fresh strawberries", desc: "Halved, as many as fit.", price: 90 },
    ],
  },
];

export const SHOP: Tab<Item>[] = [
  {
    id: "shortcakes",
    label: "Shortcakes",
    items: [
      { id: "s-slice", name: "Shortcake slice", desc: "One generous slice, coulis on the side.", price: 420 },
      { id: "s-half", name: "Half shortcake", desc: "Serves 4. Coulis jar included.", price: 1250 },
      { id: "s-whole", name: "Whole shortcake", desc: "Serves 8. Coulis jar included.", price: 2400 },
      { id: "s-minis", name: "Mini shortcakes", desc: "Box of 6 individual shortcakes.", price: 1500 },
    ],
  },
  {
    id: "gifts",
    label: "Gift boxes",
    items: [
      { id: "g-melt", name: "The Slow Melt box", desc: "Two shortcake slices and a 200 ml coulis jar.", price: 1150 },
      { id: "g-five", name: "Five Flavours box", desc: "One slice of each flavour.", price: 2200 },
      { id: "g-celebrate", name: "Celebration box", desc: "Whole shortcake, candles and a handwritten card.", price: 2750 },
    ],
  },
  {
    id: "addons",
    label: "Add-ons",
    items: [
      { id: "a-coulis", name: "Coulis jar", desc: "200 ml of strawberry coulis. Keeps a week, chilled.", price: 350 },
      { id: "a-candles", name: "Candle set", desc: "Twelve thin gold candles.", price: 120 },
      { id: "a-card", name: "Handwritten card", desc: "Your message, written by hand.", price: 80 },
    ],
  },
];

export interface Plan {
  id: string;
  label: string;
  price: string;
  summary: string;
  includes: string[];
}

export const PLANS: Plan[] = [
  {
    id: "monthly",
    label: "Monthly",
    price: "₹1,999 a month",
    summary: "Four slices of the month's flavour, delivered on the first Friday.",
    includes: ["4 slices of the flavour of the month", "A 200 ml coulis jar", "Free delivery within the city", "Pause or cancel any month"],
  },
  {
    id: "fortnightly",
    label: "Fortnightly",
    price: "₹3,699 a month",
    summary: "Two boxes a month, on the first and third Fridays.",
    includes: ["8 slices a month across two flavours", "Two coulis jars", "Free delivery within the city", "Pause or cancel any month"],
  },
  {
    id: "gift",
    label: "Gift, 3 months",
    price: "₹5,499 once",
    summary: "Three monthly boxes for someone else, with a card in the first.",
    includes: ["3 monthly boxes", "A handwritten card with the first box", "Choose the start month", "No renewal"],
  },
];

export const formatPrice = (n: number) => "₹" + n.toLocaleString("en-IN");
