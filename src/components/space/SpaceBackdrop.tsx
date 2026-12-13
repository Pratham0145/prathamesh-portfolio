import { lazy, Suspense, useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { StopSpot } from "@/lib/projectStops";
import type { SceneMode } from "@/hooks/useSceneMode";
import { useLayerTint } from "@/hooks/useLayerTint";
import { LAYER_TOKENS } from "@/lib/layers";
import { sceneBridge } from "@/lib/sceneBridge";
import { InspectOverlay } from "./InspectOverlay";
import { ExploreOverlay } from "./ExploreOverlay";

import posterWide from "@/assets/space-poster-wide.jpg.asset.json";
import posterTall from "@/assets/space-poster-tall.jpg.asset.json";

const SpaceCanvas = lazy(() => import("./SpaceCanvas"));

const LOADER_DELAY_MS = 200;
const LOADER_MAX_MS = 1500;

/**
 * The sky poster paints instantly; the 3D scene loads after first paint and fades in over it.
 * Reduced motion and devices without WebGL get a still picture of the opening scene instead.
 */
export function SpaceBackdrop({
  progress,
  brand,
  spots,
  mode,
}: {
  progress: RefObject<number>;
  brand: string;
  spots: StopSpot[];
  mode: SceneMode;
}) {
  const [started, setStarted] = useState(false);
  const [ready, setReady] = useState(false);
  const [loader, setLoader] = useState(false);
  const bar = useRef<HTMLSpanElement>(null);
  const poster = useLayerTint<HTMLDivElement>(progress, LAYER_TOKENS.length);

  // Load the scene only after first paint, when the browser is idle.
  useEffect(() => {
    if (mode !== "full" && mode !== "lite") return;
    const start = () => setStarted(true);
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(start, { timeout: 800 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(start, 300);
    return () => window.clearTimeout(id);
  }, [mode]);

  // The loader appears only if the scene is not ready almost at once, and never stays past its cap.
  useEffect(() => {
    if (!started || ready) {
      setLoader(false);
      return;
    }
    const show = window.setTimeout(() => setLoader(true), LOADER_DELAY_MS);
    const hide = window.setTimeout(() => setLoader(false), LOADER_MAX_MS);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [started, ready]);

  const onReady = useCallback(() => setReady(true), []);
  const onLoad = useCallback((percent: number) => {
    const element = bar.current;
    if (!element || percent <= 0 || percent >= 100) return;
    element.style.animation = "none";
    element.style.width = "100%";
    element.style.transform = `scaleX(${percent / 100})`;
  }, []);

  return (
    <>
      <div
        ref={poster}
        aria-hidden
        data-night-poster
        className="night-poster pointer-events-none fixed inset-0 z-0"
      />
      {mode === "still" && (
        <picture>
          <source media="(orientation: portrait)" srcSet={posterTall.url} />
          <img
            src={posterWide.url}
            alt=""
            aria-hidden
            data-still-poster
            data-shown="true"
            decoding="async"
            className="still-poster pointer-events-none fixed inset-0 z-0 h-full w-full object-cover"
          />
        </picture>
      )}
      {(mode === "full" || mode === "lite") && started && (
        <Suspense fallback={null}>
          <SpaceCanvas
            progress={progress}
            spots={spots}
            lite={mode === "lite"}
            running
            shown={ready}
            onReady={onReady}
            onLoad={onLoad}
          />
        </Suspense>
      )}
      {mode === "full" && started && <InspectOverlay />}
      {mode === "full" && started && <ExploreOverlay />}
      {mode === "full" && (
        <div
          aria-hidden
          data-skill-tip
          ref={(element) => {
            sceneBridge.skillTip = element;
            return () => {
              sceneBridge.skillTip = null;
            };
          }}
          className="skill-tip pointer-events-none fixed left-0 top-0 z-30 whitespace-nowrap rounded-full border border-border bg-card/85 px-3 py-1 text-xs font-semibold text-foreground opacity-0 backdrop-blur-md transition-opacity duration-150"
        />
      )}
      <div
        role="status"
        aria-hidden={!loader}
        data-show={loader}
        className="space-loader pointer-events-none fixed bottom-6 right-6 z-40 flex items-center gap-3 rounded-full border border-border bg-card/80 px-4 py-2 backdrop-blur-md"
      >
        <span className="font-display text-sm text-foreground">
          {brand}
          <span className="text-primary">.</span>
        </span>
        <span className="text-[10px] font-medium uppercase tracking-[0.25em] text-muted-foreground">
          Entering space
        </span>
        <span className="relative block h-px w-14 overflow-hidden bg-border">
          <span
            ref={bar}
            className="space-loader-bar absolute inset-y-0 left-0 block w-2/5 bg-primary"
          />
        </span>
      </div>
    </>
  );
}
