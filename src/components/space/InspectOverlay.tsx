import { useEffect, useRef, useSyncExternalStore } from "react";
import {
  closeInspect,
  dragInspect,
  getInspectTarget,
  inspect,
  subscribeInspect,
  zoomInspect,
} from "@/lib/inspect";
import { pauseSmoothScroll } from "@/lib/smoothScroll";

/**
 * The page's side of inspect mode. While an object is being inspected it covers the screen with a transparent layer that
 * takes the drag (turn), wheel and pinch (zoom) and shows the object's name, a Back button and a hint. The page's own
 * text steps aside (CSS on html[data-inspecting]) and page scrolling is held still. Esc or Back returns to the tour.
 */
export function InspectOverlay() {
  const target = useSyncExternalStore(subscribeInspect, getInspectTarget, () => null);
  const layer = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  useEffect(() => {
    if (!target) return;
    const element = layer.current;
    const held = pointers.current;
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    pauseSmoothScroll(true);
    document.documentElement.dataset.inspecting = "true";
    back.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeInspect();
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomInspect(Math.exp(event.deltaY * 0.0012));
    };
    window.addEventListener("keydown", key);
    element?.addEventListener("wheel", wheel, { passive: false });
    return () => {
      window.removeEventListener("keydown", key);
      element?.removeEventListener("wheel", wheel);
      held.clear();
      pauseSmoothScroll(false);
      delete document.documentElement.dataset.inspecting;
      before?.focus?.();
    };
  }, [target]);

  if (!target) return null;

  const gap = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.hypot(a.x - b.x, a.y - b.y);

  return (
    <div
      ref={layer}
      role="dialog"
      aria-label={`Inspecting ${target.title}`}
      data-inspect-layer
      className="fixed inset-0 z-[60] cursor-grab touch-none select-none active:cursor-grabbing"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        inspect.dragging = true;
      }}
      onPointerMove={(event) => {
        const before = pointers.current.get(event.pointerId);
        if (!before) return;
        const now = { x: event.clientX, y: event.clientY };
        if (pointers.current.size === 1) {
          dragInspect(now.x - before.x, now.y - before.y);
        } else if (pointers.current.size === 2) {
          const other = [...pointers.current].find(([id]) => id !== event.pointerId)?.[1];
          if (other) {
            const was = gap(before, other);
            const is = gap(now, other);
            if (was > 0 && is > 0) zoomInspect(was / is);
          }
        }
        pointers.current.set(event.pointerId, now);
      }}
      onPointerUp={(event) => {
        pointers.current.delete(event.pointerId);
        if (!pointers.current.size) inspect.dragging = false;
      }}
      onPointerCancel={(event) => {
        pointers.current.delete(event.pointerId);
        if (!pointers.current.size) inspect.dragging = false;
      }}
    >
      <div className="pointer-events-none absolute left-6 top-24 max-w-[70vw] sm:left-10">
        <p className="text-[11px] font-medium uppercase tracking-[0.25em] text-primary">
          Inspecting
        </p>
        <h2 className="mt-1 font-display text-3xl uppercase leading-none text-foreground sm:text-5xl">
          {target.title}
        </h2>
        {target.subtitle && (
          <p className="mt-2 max-w-md text-sm text-muted-foreground">{target.subtitle}</p>
        )}
      </div>
      <button
        ref={back}
        type="button"
        data-no-pick
        onPointerDown={(event) => event.stopPropagation()}
        onClick={closeInspect}
        className="absolute right-6 top-24 rounded-full border border-border bg-card/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-foreground backdrop-blur-md transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:right-10"
      >
        Back
      </button>
      <p className="pointer-events-none absolute bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-border bg-card/70 px-4 py-1.5 text-[11px] text-muted-foreground backdrop-blur-md">
        Drag to rotate · Scroll or pinch to zoom · Esc to go back
      </p>
    </div>
  );
}
