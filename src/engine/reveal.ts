/**
 * Load entrance: every [data-rv] element, in document order, rises in once. Runs on
 * document.fonts.ready, or after 400 ms at the latest. While <html> has `rv-pending`,
 * a CSS failsafe still shows everything after 3 s.
 */
export function runEntrance(): () => void {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let entered = false;
  const go = () => {
    if (entered) return;
    entered = true;
    const items = [...document.querySelectorAll<HTMLElement>("[data-rv]")];
    document.documentElement.classList.remove("rv-pending");
    if (reduced || !Element.prototype.animate) return;
    items.forEach((n, i) =>
      n.animate([{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], {
        duration: 1000,
        delay: 120 + i * 85,
        easing: "cubic-bezier(.22,1,.36,1)",
        fill: "backwards",
      }),
    );
  };
  if (document.fonts?.ready) void document.fonts.ready.then(go);
  const timer = window.setTimeout(go, 400);
  return () => clearTimeout(timer);
}

/** Scroll reveals for `.rv` elements: adds `.in` once when they come into view. */
export function observeReveals(): () => void {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const list = document.querySelectorAll<HTMLElement>(".rv");
  if (reduced || !("IntersectionObserver" in window)) {
    list.forEach((n) => n.classList.add("in"));
    return () => {};
  }
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      }),
    { rootMargin: "0px 0px -12% 0px" },
  );
  list.forEach((n) => io.observe(n));
  return () => io.disconnect();
}
