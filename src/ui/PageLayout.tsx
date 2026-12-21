"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChatButton, Nav } from "@/components/Chrome";
import { useBag } from "@/ui/bag";
import { PAGES, SiteMenu } from "@/ui/SiteMenu";

/** Layout for every page except the scroll story: solid nav, content, footer. */
export function PageLayout({ title, children }: { title: string; children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const { count } = useBag();
  useEffect(() => {
    document.title = `${title} — Rubelle`;
    document.documentElement.classList.remove("rv-pending");
  }, [title]);
  // Same phone tier as the scroll story (html.pt), so the nav sizes the same way.
  useEffect(() => {
    const root = document.documentElement;
    const set = () => root.classList.toggle("pt", innerWidth <= 820 || (innerHeight > innerWidth && innerWidth <= 1100));
    set();
    addEventListener("resize", set);
    return () => {
      removeEventListener("resize", set);
      root.classList.remove("pt");
    };
  }, []);
  return (
    <div className="pg">
      <Nav variant="page" bagCount={count} onMenu={() => setMenuOpen(true)} />
      <main className="pg-main">{children}</main>
      <footer className="pg-footer">
        <div className="pg-footer-in">
          <p className="serif pg-footer-brand">RUBELLE</p>
          <nav aria-label="Footer">
            {PAGES.map((p) => (
              <Link key={p.to} href={p.to}>
                {p.label}
              </Link>
            ))}
          </nav>
          <p className="pg-footer-note">
            Rubelle is a fictional dessert house made for this demo. Orders, messages and signups are saved for the kitchen;
            nothing is charged online.
          </p>
        </div>
      </footer>
      <ChatButton />
      <SiteMenu open={menuOpen} onClose={closeMenu} />
    </div>
  );
}
