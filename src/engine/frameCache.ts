import { FPS } from "../config";
import { clamp } from "./math";

/** Captured frames are stored at this size. */
export const CAP_W = 1440;
export const CAP_H = 810;
const BMP_MAX = 36;

/**
 * A clip's frames as JPEG blobs (all of them, once captured) plus an LRU window of
 * decoded ImageBitmaps around the current frame.
 */
export class Clip {
  readonly blobs: (Blob | undefined)[];
  readonly bmp = new Map<number, ImageBitmap>();
  private pend = new Map<number, Promise<void>>();
  cur = 0;
  got = 0;
  onFrame: () => void = () => {};

  constructor(
    readonly url: string,
    readonly n: number,
  ) {
    this.blobs = new Array(n);
  }

  /** Play the clip once at 1.5×, filing every presented frame; then seek to any missed ones. */
  capture(): Promise<void> {
    return new Promise((resolve) => {
      const v = document.createElement("video");
      v.crossOrigin = "anonymous";
      v.muted = true;
      v.playsInline = true;
      v.preload = "auto";
      v.setAttribute("muted", "");
      v.setAttribute("playsinline", "");
      const c = document.createElement("canvas");
      c.width = CAP_W;
      c.height = CAP_H;
      const x = c.getContext("2d")!;
      const taken = new Set<number>();
      const grab = (i: number) => {
        if (i < 0 || i >= this.n || taken.has(i)) return;
        taken.add(i);
        x.drawImage(v, 0, 0, CAP_W, CAP_H);
        c.toBlob(
          (b) => {
            if (b) {
              this.blobs[i] = b;
              this.got++;
              this.onFrame();
            }
          },
          "image/jpeg",
          0.9,
        );
      };
      const fill = async () => {
        for (let i = 0; i < this.n; i++) {
          if (taken.has(i)) continue;
          await new Promise<void>((r) => {
            v.addEventListener("seeked", () => r(), { once: true });
            v.currentTime = Math.min((i + 0.5) / FPS, v.duration - 0.001);
          });
          grab(i);
        }
        resolve();
      };
      v.addEventListener(
        "loadeddata",
        () => {
          if (!("requestVideoFrameCallback" in v)) {
            void fill();
            return;
          }
          let done = false;
          const finish = () => {
            if (done) return;
            done = true;
            v.pause();
            void fill();
          };
          const cb: VideoFrameRequestCallback = (_now, md) => {
            grab(Math.round(md.mediaTime * FPS));
            if (!done) v.requestVideoFrameCallback(cb);
          };
          v.requestVideoFrameCallback(cb);
          v.addEventListener("ended", finish, { once: true });
          setTimeout(finish, (v.duration / 1.5 + 4) * 1000);
          v.playbackRate = 1.5;
          v.play().catch(finish);
        },
        { once: true },
      );
      v.src = this.url;
      v.load();
    });
  }

  /** The decoded frame i, or null (and start decoding it if its blob exists). */
  bitmap(i: number): ImageBitmap | null {
    const b = this.bmp.get(i);
    if (b) return b;
    const blob = this.blobs[i];
    if (blob && !this.pend.has(i)) {
      this.pend.set(
        i,
        createImageBitmap(blob)
          .then((bm) => {
            this.pend.delete(i);
            this.bmp.set(i, bm);
            this.onFrame();
            if (this.bmp.size > BMP_MAX) {
              // Drop the frame farthest from where we are.
              let far = -1;
              let fd = -1;
              for (const k of this.bmp.keys()) {
                const d = Math.abs(k - this.cur);
                if (d > fd) {
                  fd = d;
                  far = k;
                }
              }
              if (far >= 0) {
                this.bmp.get(far)?.close();
                this.bmp.delete(far);
              }
            }
          })
          .catch(() => {
            this.pend.delete(i);
          }),
      );
    }
    return null;
  }

  nearestBitmap(i: number): [number, ImageBitmap] | null {
    let best: [number, ImageBitmap] | null = null;
    let bd = 1e9;
    for (const [k, b] of this.bmp) {
      const d = Math.abs(k - i);
      if (d < bd) {
        bd = d;
        best = [k, b];
      }
    }
    return best;
  }

  framePos(t: number) {
    return clamp(t * FPS, 0, this.n - 1);
  }
}

/* ---------- One set of clips per visit ---------- */

import { ASSETS } from "../config";

let shared: { clip1: Clip; clip2: Clip; started: boolean } | null = null;

/** The two clips, shared across mounts so leaving and returning to the home page never re-downloads them. */
export function sharedClips() {
  if (!shared) shared = { clip1: new Clip(ASSETS.video1.url, ASSETS.video1.frames), clip2: new Clip(ASSETS.video2.url, ASSETS.video2.frames), started: false };
  return shared;
}

/** Starts capturing both clips once per visit. */
export function startCaptureOnce() {
  const c = sharedClips();
  if (c.started) return;
  c.started = true;
  // Load the opening first, before the offscreen cake competes for decoding.
  void c.clip1.capture();
  window.setTimeout(() => { void c.clip2.capture(); }, 1300);
}
