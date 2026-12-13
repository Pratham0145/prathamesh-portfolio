/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { FLIGHT_STOPS } from "../lib/journey";
import {
  SKILL_BUDGET,
  SKILL_LAYERS,
  STOP_CLEARANCE,
  CONSTELLATION,
  layoutConstellation,
  layoutSkills,
  skillHue,
} from "../lib/skillField";

const NAMES = Array.from({ length: 18 }, (_, i) => `Tool ${i}`);

describe("floating skill logos", () => {
  test("phones get fewer logos than desktop", () => {
    const phone = layoutSkills(NAMES, true);
    const desktop = layoutSkills(NAMES, false);
    expect(phone.length).toBe(SKILL_BUDGET.lite);
    expect(desktop.length).toBe(SKILL_BUDGET.full);
    expect(phone.length).toBeLessThan(desktop.length);
    expect(new Set(phone.map((star) => star.name)).size).toBe(phone.length);
  });
  test("every logo floats between two stops, never on one", () => {
    const legs = FLIGHT_STOPS.length - 1;
    for (const star of layoutSkills(NAMES, false)) {
      const along = (star.t * legs) % 1;
      expect(along).toBeGreaterThanOrEqual(STOP_CLEARANCE - 1e-9);
      expect(along).toBeLessThanOrEqual(1 - STOP_CLEARANCE + 1e-9);
    }
  });
  test("they sit in every depth layer, clear of the camera's path", () => {
    const stars = layoutSkills(NAMES, false);
    expect(new Set(stars.map((star) => star.layer)).size).toBe(SKILL_LAYERS.length);
    for (const star of stars) {
      expect(Math.hypot(star.offset[0], star.offset[2])).toBeGreaterThan(2);
    }
  });
  test("the layout is the same every time", () => {
    expect(layoutSkills(NAMES, false)).toEqual(layoutSkills(NAMES, false));
  });
  test("each of the six categories has its own tint; anything else stays neutral", () => {
    expect(skillHue("LangGraph")).toBe(0);
    expect(skillHue("PyTorch")).toBe(1);
    expect(skillHue("Redis")).toBe(2);
    expect(skillHue("FastAPI")).toBe(3);
    expect(skillHue("n8n")).toBe(4);
    expect(skillHue("Docker")).toBe(5);
    expect(skillHue("Something unknown")).toBeNull();
  });
});

const GROUPS = [0, 1, 2, 3].map((g) => Array.from({ length: 9 }, (_, i) => `Tool ${g}-${i}`));
const SHAPES = [0.46, 0.88, 1.6, 2.2];

describe("skills constellation", () => {
  test("phones show fewer logos than desktop", () => {
    const phone = layoutConstellation(GROUPS, true, 0.46).stars;
    const desktop = layoutConstellation(GROUPS, false, 1.6).stars;
    expect(phone.length).toBe(CONSTELLATION.lite * GROUPS.length);
    expect(desktop.length).toBe(CONSTELLATION.full * GROUPS.length);
    expect(phone.length).toBeLessThan(desktop.length);
  });
  const HALF_HEIGHT = Math.tan((22.5 * Math.PI) / 180) * CONSTELLATION.distance;
  test("logos are grouped by category: each stays inside its own block", () => {
    for (const aspect of SHAPES) {
      const { clusters, stars } = layoutConstellation(GROUPS, false, aspect);
      expect(clusters.length).toBe(GROUPS.length);
      for (const star of stars) {
        const cluster = clusters[star.group];
        expect(GROUPS[star.group]).toContain(star.name);
        expect(Math.abs(star.offset[0] - (cluster?.centre[0] ?? 0))).toBeLessThanOrEqual(
          (cluster?.half[0] ?? 0) + 1e-9,
        );
        expect(Math.abs(star.offset[1] - (cluster?.centre[1] ?? 0))).toBeLessThanOrEqual(
          (cluster?.half[1] ?? 0) + 1e-9,
        );
      }
    }
  });
  test("category blocks never overlap and logos never touch, on any screen shape", () => {
    for (const aspect of SHAPES) {
      const { clusters, stars } = layoutConstellation(GROUPS, false, aspect);
      clusters.forEach((a, i) =>
        clusters.slice(i + 1).forEach((b) => {
          const apartX = Math.abs(a.centre[0] - b.centre[0]) >= a.half[0] + b.half[0] - 1e-9;
          const apartY = Math.abs(a.centre[1] - b.centre[1]) >= a.half[1] + b.half[1] - 1e-9;
          expect(apartX || apartY).toBe(true);
        }),
      );
      stars.forEach((a, i) =>
        stars.slice(i + 1).forEach((b) => {
          expect(
            Math.max(Math.abs(a.offset[0] - b.offset[0]), Math.abs(a.offset[1] - b.offset[1])),
          ).toBeGreaterThanOrEqual(a.size - 1e-9);
        }),
      );
    }
  });
  test("every logo is inside the view, below the heading", () => {
    for (const aspect of SHAPES) {
      for (const lite of [false, true]) {
        const reserve = 0.2;
        for (const star of layoutConstellation(GROUPS, lite, aspect, reserve).stars) {
          expect(Math.abs(star.offset[0]) + star.size / 2).toBeLessThanOrEqual(
            HALF_HEIGHT * aspect,
          );
          expect(star.offset[1] + star.size / 2).toBeLessThanOrEqual(
            HALF_HEIGHT * (1 - reserve * 2) + 1e-9,
          );
          expect(star.offset[1] - star.size / 2).toBeGreaterThanOrEqual(-HALF_HEIGHT);
        }
      }
    }
  });
  test("on a desktop screen the logos are about twice their earlier size and the group fills the view", () => {
    // Earlier: eight logos in a circle of radius 1.5, each 1.5 / sqrt(8) wide.
    const before = 1.5 / Math.sqrt(8);
    const { stars } = layoutConstellation(GROUPS, false, 1.6);
    expect(stars[0]?.size ?? 0).toBeGreaterThanOrEqual(before * 1.8);
    const xs = stars.map((star) => star.offset[0]);
    const ys = stars.map((star) => star.offset[1]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(HALF_HEIGHT * 1.6 * 2 * 0.65);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(HALF_HEIGHT * 2 * 0.4);
  });
  test("six categories fit the view, each in its own hue, on desktop and phone", () => {
    const six = [0, 1, 2, 3, 4, 5].map((g) =>
      Array.from({ length: 8 }, (_, i) => `Tool ${g}-${i}`),
    );
    for (const [lite, aspect] of [
      [false, 1.6],
      [true, 0.46],
    ] as const) {
      const { clusters, stars } = layoutConstellation(six, lite, aspect, 0.2);
      expect(clusters.map((cluster) => cluster.hue)).toEqual([0, 1, 2, 3, 4, 5]);
      expect(stars.length).toBe((lite ? CONSTELLATION.lite : CONSTELLATION.full) * 6);
      for (const star of stars) {
        expect(Math.abs(star.offset[0]) + star.size / 2).toBeLessThanOrEqual(HALF_HEIGHT * aspect);
        expect(star.offset[1] - star.size / 2).toBeGreaterThanOrEqual(-HALF_HEIGHT);
      }
    }
  });
  test("each category takes its own hue and the layout is the same every time", () => {
    const { clusters } = layoutConstellation(GROUPS, false, 1.6);
    expect(clusters.map((cluster) => cluster.hue)).toEqual([0, 1, 2, 3]);
    expect(layoutConstellation(GROUPS, false, 1.6)).toEqual(
      layoutConstellation(GROUPS, false, 1.6),
    );
  });
});
