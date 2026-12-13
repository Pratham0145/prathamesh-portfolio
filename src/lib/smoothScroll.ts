import Lenis from "lenis";

let instance: Lenis | null = null;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Starts Lenis smooth scrolling (skipped for reduced motion). Returns the cleanup. */
export function startSmoothScroll(): () => void {
  if (reducedMotion() || instance) return () => {};
  const lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.11 });
  instance = lenis;
  return () => {
    lenis.destroy();
    if (instance === lenis) instance = null;
  };
}

/** Scrolls the page to a vertical position through Lenis when it runs, natively otherwise; `jump` goes there at once. */
export function scrollToY(top: number, jump = false) {
  if (instance) instance.scrollTo(top, { immediate: jump });
  else window.scrollTo({ top, behavior: jump || reducedMotion() ? "auto" : "smooth" });
}

/** Holds the page still while a panel is open over it, and lets it scroll again after. */
export function pauseSmoothScroll(paused: boolean) {
  if (paused) instance?.stop();
  else instance?.start();
}
