import { useCallback, useEffect, useState } from "react";

/**
 * The home background a device gets, decided once after mount: "full" 3D on desktop, "lite" 3D on phones,
 * "still" (a poster image) for reduced motion or no WebGL, and null until decided (and on the server).
 */
export type SceneMode = "full" | "lite" | "still" | null;

const SKIP_KEY = "home-skip-animation";

const readSkip = () => {
  try {
    return window.localStorage.getItem(SKIP_KEY) === "1";
  } catch {
    return false;
  }
};

/**
 * `mode` is what the page shows. A visitor can skip the animation: the page then shows the still version, and the
 * choice is remembered on that device. `canAnimate` is true when the device itself could run the 3D scene.
 */
export function useSceneMode(): {
  mode: SceneMode;
  canAnimate: boolean;
  skipped: boolean;
  setSkipped: (skip: boolean) => void;
} {
  const [device, setDevice] = useState<SceneMode>(null);
  const [skipped, setSkip] = useState(false);
  useEffect(() => {
    const still =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !document.createElement("canvas").getContext("webgl2");
    setSkip(readSkip());
    setDevice(still ? "still" : window.matchMedia("(min-width: 768px)").matches ? "full" : "lite");
  }, []);
  const setSkipped = useCallback((skip: boolean) => {
    setSkip(skip);
    try {
      if (skip) window.localStorage.setItem(SKIP_KEY, "1");
      else window.localStorage.removeItem(SKIP_KEY);
    } catch {
      // Storage can be blocked; the choice then lasts for this visit only.
    }
  }, []);
  const canAnimate = device === "full" || device === "lite";
  return { mode: device && skipped ? "still" : device, canAnimate, skipped, setSkipped };
}
