import { useEffect, useRef, type RefObject } from "react";
import { layerColorCss } from "@/lib/layers";

/**
 * Keeps `--layer-color` on one element in step with the scroll progress ref, so its CSS can tint itself per layer.
 * Written straight to the element (never React state), and only when the blend changes.
 */
export function useLayerTint<T extends HTMLElement>(progress: RefObject<number>, hues: number) {
  const target = useRef<T>(null);
  useEffect(() => {
    let frame = 0;
    let shown = "";
    const update = () => {
      frame = 0;
      const color = layerColorCss(progress.current ?? 0, hues);
      if (color === shown) return;
      shown = color;
      target.current?.style.setProperty("--layer-color", color);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [progress, hues]);
  return target;
}
