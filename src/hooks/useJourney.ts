import { useEffect, useRef } from "react";
import { startSmoothScroll } from "@/lib/smoothScroll";
import { flightProgress, heroScroll, stopTextOpacity, type FlightAnchor } from "@/lib/journey";
import { sceneBridge } from "@/lib/sceneBridge";

/**
 * Tracks the flight through space from the page scroll. Every screen marked with data-flight-at (and data-flight-hold)
 * is a stop: the company, project and skills screens; after the last the flight runs on to the end of the page.
 * Screens marked data-fade get their pinned text (data-fade-text) faded by scroll, one text at a time.
 * Progress lives in a ref so scrolling never re-renders.
 */
export function useJourney() {
  const progress = useRef(0);

  useEffect(() => {
    const stopSmooth = startSmoothScroll();
    const update = () => {
      const scrolled = window.scrollY;
      const anchors: FlightAnchor[] = [];
      for (const element of document.querySelectorAll<HTMLElement>("[data-flight-at]")) {
        const at = Number(element.dataset["flightAt"]);
        const hold = Number(element.dataset["flightHold"] ?? 0);
        if (!Number.isFinite(at)) continue;
        anchors.push({
          top: element.getBoundingClientRect().top + scrolled,
          at,
          hold: Number.isFinite(hold) ? hold : 0,
        });
      }
      anchors.sort((a, b) => a.top - b.top);
      const end = document.documentElement.scrollHeight - window.innerHeight;
      sceneBridge.heroScroll = heroScroll(scrolled, anchors[0]?.top ?? window.innerHeight);
      progress.current = flightProgress(scrolled, anchors, end, window.innerHeight);
      // Pinned stop texts fade out fully before the next one fades in.
      for (const screen of document.querySelectorAll<HTMLElement>("[data-fade]")) {
        const text = screen.querySelector<HTMLElement>("[data-fade-text]");
        if (!text) continue;
        const opacity = stopTextOpacity(
          scrolled,
          screen.getBoundingClientRect().top + scrolled,
          screen.offsetHeight,
          window.innerHeight,
          screen.dataset["fade"] === "opening",
        );
        text.style.opacity = String(opacity);
        text.style.pointerEvents = opacity < 0.5 ? "none" : "";
      }
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    // The page grows as content loads (the latest posts); the flight is re-measured.
    const resized = new ResizeObserver(update);
    resized.observe(document.body);
    return () => {
      stopSmooth();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      resized.disconnect();
    };
  }, []);

  return { progress };
}
