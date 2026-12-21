"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChatButton, Nav, PlusMark, Rail, SideIndicator } from "@/components/Chrome";
import { Band, Cake, Cream, Hero, PinnedOverlays } from "@/components/Sections";
import { observeReveals, runEntrance } from "@/engine/reveal";
import { ScrollStory, type StoryElements } from "@/engine/scrollStory";
import { SiteMenu } from "@/ui/SiteMenu";

/**
 * The scroll story. The components render once; the engine then drives the canvas and
 * the scroll-linked styles directly through refs, so scrolling never re-renders React.
 * Leaving the page stops the engine; the captured video frames stay cached.
 */
export default function Home() {
  const stage = useRef<HTMLCanvasElement>(null);
  const miniBerry = useRef<HTMLImageElement>(null);
  const ctaBerry = useRef<HTMLImageElement>(null);
  const railLabel = useRef<HTMLDivElement>(null);
  const railFill = useRef<HTMLElement>(null);
  const dots = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLParagraphElement>(null);
  const t3a = useRef<HTMLDivElement>(null);
  const t3b = useRef<HTMLDivElement>(null);
  const cta = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const star = useRef<SVGSVGElement>(null);
  const bg2 = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => {
    document.title = "Rubelle — Strawberry Slow Melt";
    const refs = { stage, miniBerry, ctaBerry, railLabel, railFill, dots, word, t3a, t3b, cta, side, star, bg2 };
    const el = Object.fromEntries(Object.entries(refs).map(([k, r]) => [k, r.current]));
    if (Object.values(el).some((n) => !n)) return;
    const story = new ScrollStory(el as unknown as StoryElements);
    const stopStory = story.start();
    const stopEntrance = runEntrance();
    const stopReveals = observeReveals();
    return () => {
      stopStory();
      stopEntrance();
      stopReveals();
    };
  }, []);

  return (
    <>
      <Nav onMenu={() => setMenuOpen(true)} />
      <Rail labelRef={railLabel} fillRef={railFill} />
      <PlusMark />
      <ChatButton />
      <SideIndicator lineRef={side} starRef={star} />

      <canvas id="stage" ref={stage} aria-hidden="true" />

      <main>
        <Hero miniBerryRef={miniBerry} dotsRef={dots} slide={slide} onSlide={setSlide} />
        <Band />
        <Cream wordRef={word} />
        <Cake bg2Ref={bg2} />
      </main>

      <PinnedOverlays t3aRef={t3a} t3bRef={t3b} ctaRef={cta} ctaBerryRef={ctaBerry} />
      <SiteMenu open={menuOpen} onClose={closeMenu} />
    </>
  );
}
