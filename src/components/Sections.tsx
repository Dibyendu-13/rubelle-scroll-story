import { Fragment, type CSSProperties, type Ref } from "react";
import { COPY } from "../config";

/** Lines joined with <br/>, as in the original copy. */
function Lines({ lines }: { lines: readonly string[] }) {
  return lines.map((l, i) => (
    <Fragment key={i}>
      {i > 0 ? <br /> : null}
      {l}
    </Fragment>
  ));
}

const delay = (d: string) => ({ "--d": d }) as CSSProperties;

export function Hero({ miniBerryRef, dotsRef }: { miniBerryRef: Ref<HTMLImageElement>; dotsRef: Ref<HTMLDivElement> }) {
  const h = COPY.hero;
  return (
    <section className="s-hero" id="hero">
      <img className="mini-berry" ref={miniBerryRef} alt="" />
      <button type="button" className="arrow l" aria-label="Previous">
        <svg viewBox="0 0 28 20" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M27 10H2M10 2 2 10l8 8" />
        </svg>
      </button>
      <button type="button" className="arrow r" aria-label="Next">
        <svg viewBox="0 0 28 20" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M1 10h25M18 2l8 8-8 8" />
        </svg>
      </button>
      <div className="hero-copy">
        <div className="label" data-rv="">
          {h.label}
          <b>{h.labelBold}</b>
        </div>
        <h1 className="h1 serif">
          {h.title.map((line) => (
            <span key={line} data-rv="">
              {line}
            </span>
          ))}
        </h1>
        <p className="copy" data-rv="">
          <Lines lines={h.body} />
        </p>
        <button type="button" className="pill" data-rv="">
          {h.button}
        </button>
      </div>
      <div className="dots" ref={dotsRef} data-rv="">
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
    </section>
  );
}

export function Band() {
  return (
    <section className="s-band" id="band">
      <p className="band-copy serif rv">
        <Lines lines={COPY.band} />
      </p>
    </section>
  );
}

export function Cream({ wordRef }: { wordRef: Ref<HTMLParagraphElement> }) {
  const c = COPY.cream;
  return (
    <section className="s-cream" id="cream">
      <div className="cream-copy">
        <div className="label rv">
          {c.label}
          <b>{c.labelBold}</b>
        </div>
        <h2 className="h2 serif rv" style={delay(".08s")}>
          {c.title}
        </h2>
        <p className="copy rv" style={delay(".16s")}>
          <Lines lines={c.body} />
        </p>
      </div>
      <p className="cream-word serif" ref={wordRef}>
        {c.giantWord}
      </p>
    </section>
  );
}

/** The pinned section: its height gives the pin its scroll length. */
export function Cake({ bg2Ref }: { bg2Ref: Ref<HTMLDivElement> }) {
  return (
    <section className="s-cake" id="cake">
      <div className="cake-bg">
        <div className="cake-bg2" ref={bg2Ref} />
      </div>
    </section>
  );
}

/** Fixed overlays for the pinned section: title, CTA and the item cut-out. */
export function PinnedOverlays({
  t3aRef,
  t3bRef,
  ctaRef,
  ctaBerryRef,
}: {
  t3aRef: Ref<HTMLDivElement>;
  t3bRef: Ref<HTMLDivElement>;
  ctaRef: Ref<HTMLDivElement>;
  ctaBerryRef: Ref<HTMLImageElement>;
}) {
  return (
    <>
      <div className="t3">
        <div className="label" ref={t3aRef}>
          {COPY.pinned.label}
        </div>
        <div className="h3 serif" ref={t3bRef}>
          {COPY.pinned.title}
        </div>
      </div>
      <img className="cta-berry" ref={ctaBerryRef} alt="" />
      <div className="cta" ref={ctaRef}>
        <h2 className="h2 serif">{COPY.cta.title}</h2>
        <button type="button" className="pill">
          {COPY.cta.button}
        </button>
      </div>
    </>
  );
}
