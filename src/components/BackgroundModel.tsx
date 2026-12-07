import { lazy, Suspense, useEffect, useState } from "react";

const ModelCanvas = lazy(() => import("./ModelCanvas"));

/** Fixed neural network behind the page. Desktop only, off for reduced motion. */
export function BackgroundModel() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const ok = window.matchMedia("(min-width: 768px)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!ok) return;
    const start = () => setEnabled(true);
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(start);
    else setTimeout(start, 600);
  }, []);
  if (!enabled) return null;
  return (
    <div
      aria-hidden
      data-model-background
      className="pointer-events-none fixed inset-0 z-0 opacity-[0.16]"
    >
      <Suspense fallback={null}>
        <ModelCanvas />
      </Suspense>
    </div>
  );
}
