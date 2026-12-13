/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import {
  MIN_DENSITY,
  lowerQuality,
  maxDpr,
  particleDensity,
  scaledCount,
} from "../lib/sceneQuality";

describe("adaptive particle counts", () => {
  test("a capable device draws the full budget", () => {
    expect(particleDensity({ cores: 8, memory: 8 }, false)).toBe(1);
    expect(particleDensity({}, false)).toBe(1);
  });
  test("few cores or little memory draws fewer particles", () => {
    expect(particleDensity({ cores: 4 }, false)).toBeLessThan(1);
    expect(particleDensity({ cores: 8, memory: 2 }, false)).toBeLessThan(1);
  });
  test("a frame-rate drop lowers it again, but never below the floor", () => {
    const weak = particleDensity({ cores: 2 }, false);
    expect(particleDensity({ cores: 2 }, true)).toBeLessThan(weak);
    expect(particleDensity({ cores: 2 }, true)).toBeGreaterThanOrEqual(MIN_DENSITY);
    expect(particleDensity({ cores: 16 }, true)).toBe(0.5);
  });
  test("counts scale and never reach zero", () => {
    expect(scaledCount(2400, 0.5)).toBe(1200);
    expect(scaledCount(1, 0.3)).toBe(1);
  });
  test("desktop may draw at up to 2x, phones at up to 1.5x", () => {
    expect(maxDpr(false)).toBe(2);
    expect(maxDpr(true)).toBe(1.5);
  });
  test("a frame-rate drop lowers the pixel ratio step by step before it cuts the effects", () => {
    let quality = { dpr: maxDpr(false), low: false };
    quality = lowerQuality(quality);
    expect(quality).toEqual({ dpr: 1.5, low: false });
    quality = lowerQuality(quality);
    expect(quality).toEqual({ dpr: 1, low: false });
    quality = lowerQuality(quality);
    expect(quality).toEqual({ dpr: 1, low: true });
    expect(lowerQuality(quality)).toEqual({ dpr: 1, low: true });
  });
});
