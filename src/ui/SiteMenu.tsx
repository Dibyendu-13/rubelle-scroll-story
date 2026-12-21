"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FLAVOURS, MENU, formatPrice } from "@/catalog";
import { loadCutout } from "@/engine/cutout";
import { Swatch } from "@/ui/Swatch";

export const PAGES = [
  { to: "/", label: "Home", blurb: "The strawberry slow melt, scroll by scroll." },
  { to: "/story", label: "Our story", blurb: "Four slow steps from fruit to slice, and the five flavours." },
  { to: "/menu", label: "Menu", blurb: "Cakes, plated desserts, drinks and toppings, served 11 am to 11 pm." },
  { to: "/shop", label: "Shop", blurb: "Order slices, whole cakes and gift boxes for pickup or delivery." },
  { to: "/subscribe", label: "Subscribe", blurb: "A box of the month's flavour, monthly, fortnightly or as a gift." },
  { to: "/contact", label: "Contact", blurb: "Questions, custom cakes and orders. We reply within a day." },
] as const;

const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

function Preview({ to, berry }: { to: string; berry: string | null }): ReactNode {
  switch (to) {
    case "/":
      return berry ? <img src={berry} alt="" className="mp-berry" /> : <Swatch colors={FLAVOURS[0]!.swatch} size={220} />;
    case "/story":
      return (
        <ol className="mp-steps">
          {["Pick", "Melt", "Pour", "Layer"].map((s) => (
            <li key={s} className="serif">{s}</li>
          ))}
        </ol>
      );
    case "/menu":
      return (
        <div className="mp-card">
          <p className="serif mp-card-t">The Menu</p>
          {MENU[0]!.items.slice(0, 3).map((it) => (
            <p key={it.id} className="mp-card-l">
              <span>{it.name}</span>
              <span>{formatPrice(it.price)}</span>
            </p>
          ))}
        </div>
      );
    case "/shop":
      return (
        <div className="mp-shelf">
          {FLAVOURS.map((f) => (
            <Swatch key={f.id} colors={f.swatch} size={64} />
          ))}
          <p>From {formatPrice(420)} a slice</p>
        </div>
      );
    case "/subscribe":
      return (
        <div className="mp-cal">
          {MONTHS.map((m, i) => (
            <span key={i}>
              <Swatch colors={FLAVOURS[i % FLAVOURS.length]!.swatch} size={34} />
              <small>{m}</small>
            </span>
          ))}
        </div>
      );
    default:
      return (
        <dl className="mp-contact">
          <dt>Write</dt>
          <dd className="serif">hello@rubelle.example</dd>
          <dt>Visit</dt>
          <dd className="serif">Park Street, Kolkata</dd>
          <dt>Open</dt>
          <dd className="serif">Daily, 11 am – 11 pm</dd>
        </dl>
      );
  }
}

/**
 * Full-screen menu opened from the burger, as a scroll list: the wheel, a swipe or the arrow keys move
 * through the pages, the selected one slides to the middle and the preview follows. Hover previews too.
 * Click or Enter opens a page; Escape or the close button closes the menu.
 */
export function SiteMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const pathname = usePathname();
  const currentIndex = Math.max(0, PAGES.findIndex((p) => p.to === pathname));
  const current = PAGES[currentIndex]!.to;
  const [center, setCenter] = useState(currentIndex); // the page in the middle of the list
  const [shown, setShown] = useState<string>(current); // the page in the preview
  const [offset, setOffset] = useState(0);
  const [berry, setBerry] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCenter(currentIndex);
    setShown(current);
    loadCutout().then(setBerry, () => {});
  }, [open, current, currentIndex]);

  /** Move the selection by one page (clamped), keep focus on it and update the preview. */
  const step = useCallback((dir: number) => {
    setCenter((c) => {
      const next = Math.min(PAGES.length - 1, Math.max(0, c + dir));
      setShown(PAGES[next]!.to);
      listRef.current?.querySelectorAll<HTMLElement>("a")[next]?.focus({ preventScroll: true });
      return next;
    });
  }, []);

  // Slide the list so the selected page sits as near the vertical middle as the list allows.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const nav = navRef.current;
      const list = listRef.current;
      const li = list?.children[center] as HTMLElement | undefined;
      if (!nav || !list || !li) return;
      // Aim for the middle, but never slide a page out of view when the whole list fits.
      const room = nav.clientHeight - list.offsetHeight;
      const want = nav.clientHeight / 2 - (li.offsetTop + li.offsetHeight / 2);
      setOffset(Math.min(Math.max(want, Math.min(0, room)), Math.max(0, room)));
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [open, center]);

  // Wheel and touch: one page per gesture step. Trackpads send many small deltas, so they add up first.
  useEffect(() => {
    const el = ref.current;
    if (!open || !el) return;
    let acc = 0;
    let lock = 0;
    let touchY: number | null = null;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const now = performance.now();
      if (now < lock) return;
      acc += e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      if (Math.abs(acc) >= 40) {
        step(Math.sign(acc));
        acc = 0;
        lock = now + 140;
      }
    };
    const onTouchStart = (e: TouchEvent) => (touchY = e.touches[0]?.clientY ?? null);
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY;
      if (touchY === null || y === undefined) return;
      e.preventDefault();
      if (Math.abs(touchY - y) >= 44) {
        step(Math.sign(touchY - y));
        touchY = y;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
    };
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("[aria-current=page]")?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        step(e.key === "ArrowDown" ? 1 : -1);
      }
      if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        step(e.key === "End" ? PAGES.length : -PAGES.length);
      }
      if (e.key === "Tab" && ref.current) {
        const els = [...ref.current.querySelectorAll<HTMLElement>("a,button")];
        const first = els[0]!;
        const last = els[els.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    document.documentElement.classList.add("menu-open");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("menu-open");
      prev?.focus();
    };
  }, [open, onClose, step]);

  if (!open) return null;
  const page = PAGES.find((p) => p.to === shown)!;
  return (
    <div className="site-menu" role="dialog" aria-modal="true" aria-label="Site menu" ref={ref}>
      <button type="button" className="site-menu-close" onClick={onClose} aria-label="Close menu">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </button>
      <div className="site-menu-grid">
        <div className="site-menu-wheel">
          <div className="site-menu-rail" aria-hidden="true">
            <i style={{ height: `${((center + 1) / PAGES.length) * 100}%` }} />
          </div>
          <nav aria-label="Site" ref={navRef}>
            <ol ref={listRef} style={{ transform: `translateY(${offset}px)` }}>
              {PAGES.map((p, i) => (
                <li key={p.to} data-dist={Math.min(3, Math.abs(i - center))} style={{ animationDelay: `${60 + i * 50}ms` }}>
                  <Link
                    href={p.to}
                    onClick={onClose}
                    onMouseMove={() => p.to !== shown && setShown(p.to)}
                    onFocus={() => setShown(p.to)}
                    aria-current={p.to === current ? "page" : undefined}
                    className={"serif" + (p.to === shown ? " is-shown" : "")}
                  >
                    {p.label}
                    {p.to === current ? <span className="site-menu-here">You're here</span> : null}
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
        </div>
        <div className="site-menu-preview" aria-hidden="true">
          <div key={page.to} className="mp" data-page={page.to}>
            <div className="mp-art">
              <Preview to={page.to} berry={berry} />
            </div>
            <p className="mp-blurb">{page.blurb}</p>
          </div>
        </div>
      </div>
      <p className="site-menu-note">
        <span>Rubelle — Strawberry Slow Melt. Open daily, 11 am to 11 pm.</span>
        <span className="site-menu-hint">Scroll or use ↑ ↓ to browse, Enter to open</span>
      </p>
    </div>
  );
}
