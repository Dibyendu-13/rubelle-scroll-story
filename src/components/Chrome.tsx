"use client";

import type { Ref } from "react";
import Link from "next/link";
import { COPY } from "@/config";

/**
 * Fixed navigation. On the home page its colour flips over the cream section
 * (body.light-nav); on other pages it sits on a solid bar and shows the bag.
 */
export function Nav({ onMenu, variant = "home", bagCount = 0 }: { onMenu: () => void; variant?: "home" | "page"; bagCount?: number }) {
  return (
    <header className={variant === "page" ? "nav nav-solid" : "nav"}>
      <Link href="/" className="brand" data-rv="" aria-label="Rubelle home">
        <span className="wm serif">{COPY.brand}</span>
        <span className="tag">{COPY.tagline}</span>
      </Link>
      <div className="nav-r" data-rv="">
        {variant === "page" ? (
          <Link href="/shop#bag" className="nav-bag" aria-label={`Bag, ${bagCount} item${bagCount === 1 ? "" : "s"}`}>
            Bag <span className="nav-bag-n">{bagCount}</span>
          </Link>
        ) : null}
        <Link href="/subscribe" className="sub">
          {COPY.subscribe}
        </Link>
        <button type="button" className="burger" aria-label="Open menu" aria-haspopup="dialog" onClick={onMenu}>
          <i />
          <i />
          <i />
        </button>
      </div>
    </header>
  );
}

/** Left section rail: vertical "SECTION n" label and a progress track. */
export function Rail({ labelRef, fillRef }: { labelRef: Ref<HTMLDivElement>; fillRef: Ref<HTMLElement> }) {
  return (
    <aside className="rail" aria-hidden="true">
      <div className="rail-label" ref={labelRef}>
        SECTION 1
      </div>
      <div className="rail-track">
        <i className="rail-fill" ref={fillRef} />
      </div>
    </aside>
  );
}

export function PlusMark() {
  return (
    <svg className="plus" viewBox="0 0 26 26" aria-hidden="true">
      <path d="M13 1v24M1 13h24" stroke="currentColor" strokeWidth="2" fill="none" />
    </svg>
  );
}

export function ChatButton() {
  return (
    <Link href="/contact" className="chat" aria-label="Contact us">
      <svg viewBox="0 0 32 32" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round">
        <path d="M16 5C9.4 5 4.5 9.2 4.5 14.6c0 3.1 1.6 5.8 4.1 7.6l-.9 4.6 5-2.6c1 .2 2.1.3 3.3.3 6.6 0 11.5-4.3 11.5-9.9S22.6 5 16 5z" />
      </svg>
    </Link>
  );
}

/** Right-hand progress line with a star, visible only in the pinned section. */
export function SideIndicator({ lineRef, starRef }: { lineRef: Ref<HTMLDivElement>; starRef: Ref<SVGSVGElement> }) {
  return (
    <div className="side-ind" ref={lineRef} aria-hidden="true">
      <svg ref={starRef} viewBox="0 0 12 12">
        <path d="M6 0l1.3 4.7L12 6 7.3 7.3 6 12 4.7 7.3 0 6l4.7-1.3z" fill="#F8EEE6" />
      </svg>
    </div>
  );
}
