import { useEffect, useRef, useState } from "react";
import { railActive, railProgress, type RailStop } from "@/lib/rail";
import { scrollToY } from "@/lib/smoothScroll";

/** Page offsets of the markers' screens; one that sits below the last scroll position counts as the page end. */
function measure(stops: RailStop[]): number[] {
  const end = document.documentElement.scrollHeight - window.innerHeight;
  return stops.map((stop) => {
    const element = document.getElementById(stop.id);
    if (!element) return end;
    return Math.min(end, Math.max(0, element.getBoundingClientRect().top + window.scrollY));
  });
}

/** A thin rail at the right edge: it fills as the page scrolls and has one small marker per stop, each a button that jumps there. */
export function ProgressRail({ stops }: { stops: RailStop[] }) {
  const fill = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const tops = measure(stops);
      if (fill.current)
        fill.current.style.transform = `scaleY(${railProgress(window.scrollY, tops)})`;
      setActive(railActive(window.scrollY, tops, window.innerHeight));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [stops]);

  return (
    <nav
      aria-label="Page progress"
      data-progress-rail
      className="fixed right-1 top-1/2 z-40 -translate-y-1/2 sm:right-4"
    >
      <div className="relative py-3">
        <span aria-hidden className="absolute inset-y-6 left-1/2 w-px -translate-x-1/2 bg-border" />
        <span
          ref={fill}
          aria-hidden
          className="absolute inset-y-6 left-1/2 w-px origin-top -translate-x-1/2 scale-y-0 bg-primary"
        />
        <ol className="relative flex flex-col gap-2 sm:gap-3">
          {stops.map((stop, i) => (
            <li key={stop.id}>
              <button
                type="button"
                aria-label={stop.label}
                aria-current={i === active ? "step" : undefined}
                data-cursor="Go"
                onClick={() => scrollToY(measure(stops)[i] ?? 0)}
                className="group/mark relative flex h-6 w-6 items-center justify-center rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  aria-hidden
                  className={`block rounded-full border transition-all duration-300 ${
                    i === active
                      ? "h-2.5 w-2.5 border-primary bg-primary"
                      : i < active
                        ? "h-1.5 w-1.5 border-primary bg-primary"
                        : "h-1.5 w-1.5 border-muted-foreground bg-background group-hover/mark:border-foreground"
                  }`}
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute right-full mr-2 hidden whitespace-nowrap rounded-full border border-border bg-card/90 px-3 py-1 text-xs font-medium text-foreground opacity-0 transition-opacity group-hover/mark:opacity-100 group-focus-visible/mark:opacity-100 sm:block"
                >
                  {stop.label}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
