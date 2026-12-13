/** What the browser tells us about the device; either may be missing. */
export interface DeviceHints {
  cores?: number;
  memory?: number;
}

const WEAK_CORES = 4;
const WEAK_MEMORY_GB = 4;
const WEAK_DENSITY = 0.6;
const DECLINED_FACTOR = 0.5;
export const MIN_DENSITY = 0.3;

/** Share of a scene's particle budget to draw: less on weaker devices, less again once the frame rate has dropped. */
export function particleDensity(hints: DeviceHints, declined: boolean): number {
  const weak =
    (hints.cores !== undefined && hints.cores <= WEAK_CORES) ||
    (hints.memory !== undefined && hints.memory <= WEAK_MEMORY_GB);
  const density = (weak ? WEAK_DENSITY : 1) * (declined ? DECLINED_FACTOR : 1);
  return Math.max(MIN_DENSITY, density);
}

/** A particle count scaled by the density, never below one. */
export const scaledCount = (count: number, density: number) =>
  Math.max(1, Math.round(count * density));

/** Reads the hints in the browser. */
export function deviceHints(): DeviceHints {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const hints: DeviceHints = {};
  if (typeof nav.hardwareConcurrency === "number") hints.cores = nav.hardwareConcurrency;
  if (typeof nav.deviceMemory === "number") hints.memory = nav.deviceMemory;
  return hints;
}

/** Highest pixel ratio the scene draws at: 2 on desktop, less on phones. */
export const maxDpr = (lite: boolean) => (lite ? 1.5 : 2);
const DPR_STEP = 0.5;

/** What the scene draws at: the pixel-ratio ceiling, and `low` once effects and particle counts are cut too. */
export interface RenderQuality {
  dpr: number;
  low: boolean;
}

/** The next step down when the frame rate drops: first the pixel ratio, half a step at a time down to 1, then the effects. */
export function lowerQuality(quality: RenderQuality): RenderQuality {
  if (quality.dpr > 1) return { dpr: Math.max(1, quality.dpr - DPR_STEP), low: false };
  return { dpr: 1, low: true };
}
