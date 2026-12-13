import { useEffect, useRef, useSyncExternalStore } from "react";
import {
  enterExplore,
  exitExplore,
  explore,
  getExploreActive,
  glideExplore,
  lookExplore,
  subscribeExplore,
} from "@/lib/explore";
import { getInspectTarget, inspect, subscribeInspect } from "@/lib/inspect";
import { pauseSmoothScroll } from "@/lib/smoothScroll";

const MOVE_KEYS = new Set([
  "w",
  "a",
  "s",
  "d",
  "q",
  "e",
  "shift",
  " ",
  "arrowup",
  "arrowdown",
  "arrowleft",
  "arrowright",
]);

/**
 * The page's side of explore mode: a button to start it and, while it runs, a transparent layer that takes the drag (look),
 * wheel and pinch (glide), the movement keys, and a Back to tour button. The page's text steps aside (CSS on
 * html[data-exploring]) and page scrolling is held still. A click on an object still reaches the scene, so any object can be inspected.
 */
export function ExploreOverlay() {
  const active = useSyncExternalStore(subscribeExplore, getExploreActive, () => false);
  const inspecting = useSyncExternalStore(subscribeInspect, getInspectTarget, () => null);
  const layer = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  useEffect(() => {
    if (!active) return;
    const element = layer.current;
    const held = pointers.current;
    pauseSmoothScroll(true);
    document.documentElement.dataset.exploring = "true";
    const typing = (event: KeyboardEvent) =>
      event.target instanceof Element &&
      event.target.closest("input,textarea,select,[contenteditable=true]");
    const down = (event: KeyboardEvent) => {
      if (typing(event)) return;
      const key = event.key.toLowerCase();
      // Esc belongs to inspect mode while it is open or still flying out.
      if (key === "escape") {
        if (!inspect.target && inspect.blend < 0.05) exitExplore();
        return;
      }
      if (!MOVE_KEYS.has(key) || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      explore.keys.add(key);
    };
    const up = (event: KeyboardEvent) => explore.keys.delete(event.key.toLowerCase());
    const blur = () => explore.keys.clear();
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      glideExplore(-event.deltaY * 0.012);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    element?.addEventListener("wheel", wheel, { passive: false });
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      element?.removeEventListener("wheel", wheel);
      held.clear();
      explore.keys.clear();
      pauseSmoothScroll(false);
      delete document.documentElement.dataset.exploring;
    };
  }, [active]);

  if (!active) {
    if (inspecting) return null;
    return (
      <button
        type="button"
        data-no-pick
        onClick={enterExplore}
        className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-full border border-border bg-card/70 px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-foreground backdrop-blur-md transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Explore freely
      </button>
    );
  }

  const gap = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.hypot(a.x - b.x, a.y - b.y);

  return (
    <div
      ref={layer}
      data-explore-layer
      className="fixed inset-0 z-[55] touch-none select-none cursor-[inherit]"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      }}
      onPointerMove={(event) => {
        const before = pointers.current.get(event.pointerId);
        if (!before) return;
        const now = { x: event.clientX, y: event.clientY };
        if (pointers.current.size === 1) {
          lookExplore(now.x - before.x, now.y - before.y);
        } else if (pointers.current.size === 2) {
          const other = [...pointers.current].find(([id]) => id !== event.pointerId)?.[1];
          if (other) glideExplore((gap(now, other) - gap(before, other)) * 0.02);
        }
        pointers.current.set(event.pointerId, now);
      }}
      onPointerUp={(event) => pointers.current.delete(event.pointerId)}
      onPointerCancel={(event) => pointers.current.delete(event.pointerId)}
    >
      <div className="pointer-events-none absolute left-6 top-24 sm:left-10">
        <p className="text-[11px] font-medium uppercase tracking-[0.25em] text-primary">
          Exploring
        </p>
        <p className="mt-1 text-sm text-muted-foreground">Click any object to inspect it.</p>
      </div>
      <button
        type="button"
        data-no-pick
        onPointerDown={(event) => event.stopPropagation()}
        onClick={exitExplore}
        className="absolute right-6 top-24 rounded-full border border-border bg-card/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-foreground backdrop-blur-md transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:right-10"
      >
        Back to tour
      </button>
      <p className="pointer-events-none absolute bottom-8 left-1/2 max-w-[92vw] -translate-x-1/2 rounded-full border border-border bg-card/70 px-4 py-1.5 text-center text-[11px] text-muted-foreground backdrop-blur-md">
        Drag to look · W A S D to move · Q E down and up · Scroll or pinch to glide · Esc to leave
      </p>
    </div>
  );
}
