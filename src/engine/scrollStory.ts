import {
  CAKE_TOP,
  CREAM_TOP,
  P_MAX,
  PIN_LEN,
  REDUCED,
  SWAY,
  V1_MAP,
  V2_MAP,
  portraitFocus,
} from "../config";
import { loadCutout, loadPoster } from "./cutout";
import { CAP_H, CAP_W, type Clip, sharedClips, startCaptureOnce } from "./frameCache";
import { Keyer } from "./keyer";
import { clamp, mapLin, ramp } from "./math";

/** The DOM nodes the story drives directly every frame (no React re-renders on scroll). */
export interface StoryElements {
  stage: HTMLCanvasElement;
  miniBerry: HTMLImageElement;
  ctaBerry: HTMLImageElement;
  railLabel: HTMLElement;
  railFill: HTMLElement;
  dots: HTMLElement;
  word: HTMLElement;
  t3a: HTMLElement;
  t3b: HTMLElement;
  cta: HTMLElement;
  side: HTMLElement;
  star: SVGSVGElement;
  bg2: HTMLElement;
}

/**
 * The scroll-driven story: smooth wheel scrolling, the keyed video stage, and every
 * scroll-linked style. start() wires it up; the returned function tears it down.
 */
export class ScrollStory {
  private reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private root = document.documentElement;
  private keyer: Keyer | null = null;
  private clip1 = sharedClips().clip1;
  private clip2 = sharedClips().clip2;
  private poster: HTMLCanvasElement | null = null;

  // layout
  private vw = 0;
  private vh = 0;
  private portrait = false;
  private lastW = -1;
  private cw = 0;
  private ch = 0;
  private finaleCenter = 0;

  // drawing
  private needDraw = true;
  private shown = "";
  private despill = 0;

  // smooth scroll
  private sTarget = 0;
  private sCur = 0;
  private smoothing = false;

  // per-frame state
  private railIdx = 1;
  private railSwap = 0;
  private lastT = performance.now();
  private sView = 0;
  private bodyCls = "";
  private t0 = performance.now();
  private raf = 0;
  private disposed = false;

  constructor(private el: StoryElements) {}

  start(): () => void {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    const onFrame = () => {
      this.needDraw = true;
    };
    this.clip1.onFrame = onFrame;
    this.clip2.onFrame = onFrame;

    this.layout(true);
    this.keyer = Keyer.create(this.el.stage);

    loadPoster(CAP_W, CAP_H)
      .then((pc) => {
        this.poster = pc;
        this.needDraw = true;
      })
      .catch(() => {});
    loadCutout()
      .then((url) => {
        const { miniBerry, ctaBerry } = this.el;
        miniBerry.onload = () => miniBerry.classList.add("ok");
        miniBerry.src = url;
        ctaBerry.src = url;
      })
      .catch(() => {});

    if (this.keyer) startCaptureOnce();

    const onResize = () => {
      this.layout(false);
      this.needDraw = true;
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (this.root.classList.contains("menu-open")) return; // the site menu is scrolling, not the page
      e.preventDefault();
      const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      if (!this.smoothing) this.sTarget = this.sCur = scrollY;
      this.sTarget = clamp(this.sTarget + d, 0, this.maxScroll());
      this.smoothing = true;
    };
    const onScroll = () => {
      if (!this.smoothing) this.sTarget = this.sCur = scrollY;
    };

    addEventListener("resize", onResize);
    if (!this.reduced) addEventListener("wheel", onWheel, { passive: false });
    addEventListener("scroll", onScroll, { passive: true });
    this.raf = requestAnimationFrame(this.frame);

    return () => {
      this.disposed = true;
      cancelAnimationFrame(this.raf);
      clearTimeout(this.railSwap);
      removeEventListener("resize", onResize);
      removeEventListener("wheel", onWheel);
      removeEventListener("scroll", onScroll);
      this.clip1.onFrame = this.clip2.onFrame = () => {};
      document.body.className = "";
    };
  }

  private maxScroll() {
    return document.documentElement.scrollHeight - innerHeight;
  }

  /* ---------- layout ---------- */

  private layout(force: boolean) {
    const w = innerWidth;
    const h = innerHeight;
    this.portrait = w <= 820 || (h >= w && w <= 1100) || (w <= 960 && h <= 500);
    // On phones, keep --H steady when only the address bar changes height.
    if (force || w !== this.lastW || !this.portrait || Math.abs(h - this.vh) > 120) {
      this.vh = h;
      this.root.style.setProperty("--H", this.vh + "px");
    }
    this.vw = w;
    this.lastW = w;
    if (this.stackedStage) {
      const headingOffset = clamp(this.vw * 0.22, 72, 150);
      const buttonOffset = this.vw * 0.4 + 16;
      const buttonHeight = 48;
      // Center the stack from the top of the heading to the bottom of the button.
      this.finaleCenter = (this.vh + headingOffset - buttonOffset - buttonHeight) / 2;
      this.el.cta.style.setProperty("--finale-center", this.finaleCenter + "px");
      this.el.cta.style.setProperty("--finale-heading-offset", headingOffset + "px");
      this.el.cta.style.setProperty("--finale-button-offset", buttonOffset + "px");
    }
    this.sizeCanvas();
  }

  private get stackedStage() {
    return this.portrait && this.vh > this.vw;
  }

  private sizeCanvas() {
    const { stage } = this.el;
    // Keep enough canvas resolution for the full-height pour.
    this.cw = Math.max(this.vw, this.vh * 16 / 9);
    this.ch = (this.cw * 9) / 16;
    stage.style.width = this.cw + "px";
    stage.style.height = this.ch + "px";
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const bw = Math.round(Math.min(this.cw * dpr, 1920));
    const bh = Math.round((bw * 9) / 16);
    if (stage.width !== bw || stage.height !== bh) {
      stage.width = bw;
      stage.height = bh;
      this.keyer?.invalidate();
      this.needDraw = true;
    }
  }

  /* ---------- drawing ---------- */

  private drawClip(clip: Clip, t: number, tag: string): boolean {
    const keyer = this.keyer;
    if (!keyer) return false;
    const f = clip.framePos(t);
    const i = Math.floor(f);
    const j = Math.min(i + 1, clip.n - 1);
    const fr = f - i;
    clip.cur = i;
    for (const k of [i - 1, i, j, j + 1, j + 2]) if (k >= 0 && k < clip.n) clip.bitmap(k);

    let a: TexImageSource | undefined = clip.bmp.get(i);
    let b: TexImageSource | undefined = clip.bmp.get(j);
    let ka = tag + i;
    let kb = tag + j;
    let mix = fr;
    if (!a) {
      const nb = clip.nearestBitmap(i);
      if (nb && Math.abs(nb[0] - i) < 12) {
        a = b = nb[1];
        ka = kb = tag + nb[0];
        mix = 0;
      } else if (this.poster && clip === this.clip1 && i < 30) {
        a = b = this.poster;
        ka = kb = "poster";
        mix = 0;
      } else return false;
    }
    if (!b || fr < 0.002) {
      b = a;
      kb = ka;
      mix = 0;
    }
    const key = `${ka}|${kb}|${mix.toFixed(3)}|${this.despill}`;
    if (key === this.shown && !this.needDraw) return true;
    keyer.render(a, ka, b, kb, mix, this.despill);
    this.shown = key;
    this.needDraw = false;
    if (!this.el.stage.classList.contains("ready")) this.el.stage.classList.add("ready");
    return true;
  }

  /* ---------- per frame ---------- */

  private frame = (now: number) => {
    // While the full-screen site menu covers the page, skip the work; pick up where it was when it closes.
    if (this.disposed) return;
    if (this.root.classList.contains("menu-open")) {
      this.lastT = now;
      this.raf = requestAnimationFrame(this.frame);
      return;
    }
    const dt = Math.min(64, now - this.lastT);
    this.lastT = now;
    if (this.smoothing) {
      this.sCur += (this.sTarget - this.sCur) * (1 - Math.pow(1 - 0.1, dt / 16.67));
      if (Math.abs(this.sTarget - this.sCur) < 0.5) {
        this.sCur = this.sTarget;
        this.smoothing = false;
      }
      window.scrollTo(0, this.sCur);
    }
    const s = scrollY / this.vh;
    this.sView = this.reduced ? s : this.sView + (s - this.sView) * (1 - Math.pow(1 - 0.35, dt / 16.67));
    if (Math.abs(s - this.sView) < 1e-4) this.sView = s;
    this.update(this.sView, now);
    this.raf = requestAnimationFrame(this.frame);
  };

  private update(s: number, now: number) {
    const { el, reduced, vw, vh, cw, ch } = this;
    const p = clamp(((s - CAKE_TOP) / PIN_LEN) * P_MAX, 0, P_MAX);
    const isV2 = s >= CAKE_TOP;

    /* stage: which clip, which time */
    const t = reduced
      ? isV2
        ? REDUCED.v2(p)
        : REDUCED.v1(s)
      : isV2
        ? mapLin(V2_MAP, Math.min(p, 1))
        : mapLin(V1_MAP, s);
    this.despill = isV2 ? 1 : 0;
    this.drawClip(isV2 ? this.clip2 : this.clip1, t, isV2 ? "b" : "a");

    let width = cw;
    let cx = vw / 2;
    let cy = vh / 2;
    let pourFeather = 0;
    if (this.stackedStage) {
      const compactHeight = Math.min(vh * 0.78, vw * 1.22);
      if (isV2) {
        // Fill the phone during the burst, then return to the settled cake framing.
        const burst = ramp(t, 0.55, 1.4) * (1 - ramp(t, 2.15, 3.4));
        const settled = ramp(t, 2.85, 3.8);
        const framedWidth = Math.min(cw, vw * (2.02 - 0.40 * settled));
        width = framedWidth + (cw - framedWidth) * burst;
        const focus = 0.5 + 0.025 * burst + 0.045 * settled;
        cx += (0.5 - focus) * width;
        const cakeCenter = vh * 0.56;
        const framedCenter = cakeCenter + (this.finaleCenter - cakeCenter) * settled;
        cy = framedCenter + (vh / 2 - framedCenter) * burst;
      } else {
        // Start with the whole berry under the copy. Let the stream run off
        // the viewport edges during the pour, where the source frame ends.
        const opening = ramp(t, 2.05, 2.55);
        const pour = opening * (1 - ramp(t, 4.05, 5.45));
        const height = compactHeight + (vh - compactHeight) * pour;
        const lift = ramp(t, 1.25, 1.85);
        const bottom = ramp(t, 0.3, 1.2) * (1 - lift);
        const top = lift * (1 - ramp(t, 4.9, 5.65));
        pourFeather = lift * (1 - opening);
        const restingCenter = vh * (0.68 - 0.10 * ramp(t, 4.9, 5.65));
        const lowCenter = vh - height / 2;
        const highCenter = height / 2;
        cy = restingCenter * (1 - bottom - top) + lowCenter * bottom + highCenter * top;
        width = height * 16 / 9;
        const focus = portraitFocus(t);
        cx = clamp(vw / 2 + (0.5 - focus) * width, vw - width / 2, width / 2);
      }
    }
    const scale = width / cw;
    let tf = `translate3d(${(cx - width / 2).toFixed(1)}px,${(cy - ch * scale / 2).toFixed(1)}px,0) scale(${scale})`;
    if (!reduced) {
      const w = 1 - ramp(s, 0, 0.1);
      if (w > 0) {
        // idle sway of the hero item, about its own centre
        const ang = SWAY.degrees * Math.sin(((now - this.t0) / SWAY.periodMs) * Math.PI * 2) * w;
        const ox = cw * SWAY.pivotX;
        const oy = ch * SWAY.pivotY;
        tf += ` translate(${ox.toFixed(1)}px,${oy.toFixed(1)}px) rotate(${ang.toFixed(2)}deg) translate(${(-ox).toFixed(1)}px,${(-oy).toFixed(1)}px)`;
      }
    }
    el.stage.style.transform = tf;
    el.stage.style.maskImage = pourFeather > 0
      ? `linear-gradient(#000 ${100 - 16 * pourFeather}%, transparent)`
      : "";

    /* hero dots become dashes while scrolling */
    el.dots.classList.toggle("dash", s > 0.4 && s < 1.2);

    /* giant word fades in as the pour ends */
    el.word.style.opacity = reduced ? (s > 1.62 ? "1" : "0") : ramp(s, 1.62, 1.735).toFixed(3);

    /* pinned section: staggered title, fade-out, CTA */
    const f = (a: number, b: number) => (reduced ? (p >= b ? 1 : 0) : ramp(p, a, b));
    const out = 1 - f(0.82, 0.87);
    el.t3a.style.opacity = (f(0.08, 0.18) * out).toFixed(3);
    el.t3b.style.opacity = (f(0.32, 0.41) * out).toFixed(3);
    const ctaO = f(0.92, 1.15).toFixed(3);
    el.cta.style.opacity = el.ctaBerry.style.opacity = el.bg2.style.opacity = ctaO;
    el.cta.classList.toggle("on", Number(ctaO) > 0.5);
    el.side.style.opacity = ramp(s, CAKE_TOP - 0.15, CAKE_TOP).toFixed(3);
    el.star.style.top = (clamp(p / P_MAX, 0, 1) * 100).toFixed(2) + "%";

    /* rail: section label + progress */
    const idx = s < 1.08 ? 1 : s < 2.27 ? 2 : p < 0.92 ? 3 : 4;
    const prog =
      idx === 1
        ? s / 1.08
        : idx === 2
          ? (s - 1.08) / 1.19
          : idx === 3
            ? (s - 2.27) / (0.5 + (0.92 * PIN_LEN) / P_MAX)
            : (p - 0.92) / (P_MAX - 0.92);
    el.railFill.style.height = (clamp(prog, 0.08, 1) * 100).toFixed(1) + "%";
    if (idx !== this.railIdx) {
      this.railIdx = idx;
      el.railLabel.style.opacity = "0";
      clearTimeout(this.railSwap);
      this.railSwap = window.setTimeout(
        () => {
          el.railLabel.textContent = "SECTION " + this.railIdx;
          el.railLabel.style.opacity = "1";
        },
        reduced ? 0 : 180,
      );
    }

    /* chrome colour flips over the cream section */
    const creamTop = (CREAM_TOP - s) * vh;
    const cakeTop = (CAKE_TOP - s) * vh;
    const over = (y: number) => creamTop <= y && cakeTop > y;
    const u = this.portrait ? 1 : Math.min(vw / 1440, vh / 635);
    const cls =
      (over(36 * u) ? " light-nav" : "") + (over(vh * 0.5) ? " light-rail" : "") + (over(vh - 50 * u) ? " light-plus" : "");
    if (cls !== this.bodyCls) {
      this.bodyCls = cls;
      document.body.className = cls.trim();
    }
  }
}
