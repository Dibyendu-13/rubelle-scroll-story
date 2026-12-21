import { ASSETS } from "../config";
import { clamp } from "./math";

/** Builds the poster: the still at its scale, centred on flat green, as video 1's first frame. */
let posterP: Promise<HTMLCanvasElement> | null = null;
let cutoutP: Promise<string> | null = null;

export function loadPoster(width: number, height: number): Promise<HTMLCanvasElement> {
  return (posterP ??= new Promise((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => {
      const pc = document.createElement("canvas");
      pc.width = width;
      pc.height = height;
      const px = pc.getContext("2d")!;
      px.fillStyle = ASSETS.posterGreen;
      px.fillRect(0, 0, width, height);
      const k = ASSETS.posterScale;
      const w = width * k;
      const h = height * k;
      px.drawImage(im, (width - w) / 2, (height - h) / 2, w, h);
      resolve(pc);
    };
    im.onerror = reject;
    im.src = ASSETS.still(1440);
  }));
}

/** Keys the still once on the CPU and crops the item: a PNG data URL for the cut-outs. */
export function loadCutout(): Promise<string> {
  return (cutoutP ??= new Promise((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => {
      const W = im.naturalWidth;
      const H = im.naturalHeight;
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const x = c.getContext("2d")!;
      x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, W, H);
      const p = d.data;
      const ss = (a: number, b: number, v: number) => {
        const t = clamp((v - a) / (b - a), 0, 1);
        return t * t * (3 - 2 * t);
      };
      for (let k = 0; k < p.length; k += 4) {
        const r = p[k]!;
        const g = p[k + 1]!;
        const b = p[k + 2]!;
        const mx = Math.max(r, b);
        const al = 1 - ss(0.1, 0.38, (g - mx) / 255);
        p[k + 1] = Math.min(g, mx * 0.96);
        p[k + 3] = Math.round(al * 255);
      }
      x.putImageData(d, 0, 0);
      const s = W / 1440;
      const [bx0, by0, bw0, bh0] = ASSETS.cutoutBox;
      const bx = Math.floor(bx0 * s);
      const by = Math.floor(by0 * s);
      const bw = Math.ceil(bw0 * s);
      const bh = Math.ceil(bh0 * s);
      const o = document.createElement("canvas");
      o.width = bw;
      o.height = bh;
      o.getContext("2d")!.drawImage(c, bx, by, bw, bh, 0, 0, bw, bh);
      resolve(o.toDataURL("image/png"));
    };
    im.onerror = reject;
    im.src = ASSETS.still(720);
  }));
}
