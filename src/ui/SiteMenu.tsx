"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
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

/** Full-screen menu opened from the burger. Hover or focus a page to preview it; Escape or a link closes it. */
export function SiteMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const current = PAGES.find((p) => p.to === pathname)?.to ?? "/";
  const [shown, setShown] = useState<string>(current);
  const [berry, setBerry] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setShown(current);
    loadCutout().then(setBerry, () => {});
  }, [open, current]);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("[aria-current=page]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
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
  }, [open, onClose]);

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
        <nav aria-label="Site">
          <ol>
            {PAGES.map((p, i) => (
              <li key={p.to} style={{ animationDelay: `${60 + i * 50}ms` }}>
                <Link
                  href={p.to}
                  onClick={onClose}
                  onMouseEnter={() => setShown(p.to)}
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
        <div className="site-menu-preview" aria-hidden="true">
          <div key={page.to} className="mp" data-page={page.to}>
            <div className="mp-art">
              <Preview to={page.to} berry={berry} />
            </div>
            <p className="mp-blurb">{page.blurb}</p>
          </div>
        </div>
      </div>
      <p className="site-menu-note">Rubelle — Strawberry Slow Melt. Open daily, 11 am to 11 pm.</p>
    </div>
  );
}
