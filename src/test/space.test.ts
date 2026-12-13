/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  COMPANY_AT,
  COMPANY_HOLD,
  COMPANY_STOP,
  FLIGHT_STOPS,
  HERO_HOLD,
  HERO_SCREENS,
  STOP_OVERLAP,
  STOP_SCREENS,
  PROJECT_HOLD,
  PROJECT_STOPS,
  SKILLS_AT,
  SKILLS_HOLD,
  SKILLS_STOP,
  coreMorph,
  flightProgress,
  heroScroll,
  stopAt,
  stopTextOpacity,
  type FlightAnchor,
} from "../lib/journey";
import portfolio from "../data/portfolio.json";

// A page in a 1000px tall window: the opening, then the company screen, five project screens and the skills screen,
// each sliding up under the one before it by the overlap.
const VIEW = 1000;
const HERO_HEIGHT = VIEW * HERO_SCREENS;
const HEIGHT = VIEW * STOP_SCREENS;
const FIRST_TOP = HERO_HEIGHT - VIEW * STOP_OVERLAP;
const SCREEN = HEIGHT - VIEW * STOP_OVERLAP;
const PROJECT_TOP = FIRST_TOP + SCREEN;
const SKILLS_TOP = PROJECT_TOP + SCREEN * PROJECT_STOPS.length;
const END = 20000;
const ANCHORS: FlightAnchor[] = [
  { top: FIRST_TOP, at: COMPANY_AT, hold: COMPANY_HOLD },
  ...PROJECT_STOPS.map((stop, i) => ({
    top: PROJECT_TOP + SCREEN * i,
    at: stopAt(stop),
    hold: PROJECT_HOLD,
  })),
  { top: SKILLS_TOP, at: SKILLS_AT, hold: SKILLS_HOLD },
];
const at = (scrolled: number) => flightProgress(scrolled, ANCHORS, END, VIEW);

describe("flight through space", () => {
  test("the camera holds at the opening while the particles condense", () => {
    expect(at(0)).toBe(0);
    expect(at(FIRST_TOP * HERO_HOLD)).toBe(0);
    expect(at(FIRST_TOP * (HERO_HOLD + 0.2))).toBeGreaterThan(0);
  });
  test("the skills stop comes straight after the last project, with no empty waypoint between", () => {
    expect(SKILLS_STOP).toBe((PROJECT_STOPS.at(-1) ?? 0) + 1);
  });
  test("the stops come in the order: company, projects one to five, skills", () => {
    expect(PROJECT_STOPS.length).toBe(5);
    const stops = [COMPANY_STOP, ...PROJECT_STOPS, SKILLS_STOP];
    expect([...stops].sort((a, b) => a - b)).toEqual(stops);
    expect(new Set(stops).size).toBe(stops.length);
    expect(stops.every((stop) => stop > 0 && stop < FLIGHT_STOPS.length - 1)).toBe(true);
  });
  test("it is inside the company nebula as that screen arrives, right after the opening, and waits there", () => {
    expect(at(FIRST_TOP - 300)).toBeLessThan(COMPANY_AT);
    expect(at(FIRST_TOP)).toBeCloseTo(COMPANY_AT);
    expect(at(FIRST_TOP + VIEW * COMPANY_HOLD)).toBeCloseTo(COMPANY_AT);
  });
  test("it reaches each project as its screen arrives, and waits there", () => {
    PROJECT_STOPS.forEach((stop, i) => {
      const top = PROJECT_TOP + SCREEN * i;
      expect(at(top)).toBeCloseTo(stopAt(stop));
      expect(at(top + VIEW * PROJECT_HOLD)).toBeCloseTo(stopAt(stop));
    });
  });
  test("between two projects it is between their stops", () => {
    const between = at(PROJECT_TOP + SCREEN - 300);
    expect(between).toBeGreaterThan(stopAt(PROJECT_STOPS[0]));
    expect(between).toBeLessThan(stopAt(PROJECT_STOPS[1]));
  });
  test("after the last project it reaches the skills and waits there", () => {
    expect(at(SKILLS_TOP)).toBeCloseTo(SKILLS_AT);
    expect(at(SKILLS_TOP + VIEW * SKILLS_HOLD)).toBeCloseTo(SKILLS_AT);
  });
  test("it then flies on evenly and ends with the page, at the contact screen", () => {
    const from = SKILLS_TOP + VIEW * SKILLS_HOLD;
    expect(at((from + END) / 2)).toBeCloseTo((SKILLS_AT + 1) / 2);
    expect(at(END)).toBe(1);
    expect(at(END + 500)).toBe(1);
  });
  test("progress never goes backwards as the page scrolls", () => {
    let last = 0;
    for (let y = 0; y <= END; y += 50) {
      expect(at(y)).toBeGreaterThanOrEqual(last);
      last = at(y);
    }
  });
  test("a page that ends at its last stop stays there", () => {
    const only: FlightAnchor[] = [{ top: 2200, at: 0.3, hold: 0.6 }];
    expect(flightProgress(2500, only, 2500, VIEW)).toBeCloseTo(0.3);
  });
  test("the particles are a cloud at the top and a core halfway down the opening screen", () => {
    expect(coreMorph(heroScroll(0, FIRST_TOP))).toBe(0);
    expect(coreMorph(heroScroll(FIRST_TOP / 2, FIRST_TOP))).toBe(1);
    expect(coreMorph(heroScroll(FIRST_TOP, FIRST_TOP))).toBe(1);
  });
});

describe("stop texts", () => {
  // The opening screen, then every stop screen, as [top, height].
  const screens: [number, number][] = [
    [0, HERO_HEIGHT],
    ...ANCHORS.map((anchor): [number, number] => [anchor.top, HEIGHT]),
  ];
  const shown = (y: number) =>
    screens.map(([top, height], i) => stopTextOpacity(y, top, height, VIEW, i === 0));
  test("two stop texts are never shown at once, the opening included", () => {
    for (let y = 0; y <= SKILLS_TOP + SCREEN; y += 10) {
      expect(shown(y).filter((opacity) => opacity > 0).length).toBeLessThanOrEqual(1);
    }
  });
  test("the opening text is there from the start and gone before the company text begins", () => {
    expect(shown(0)[0]).toBe(1);
    expect(shown(HERO_HEIGHT - VIEW)[0]).toBe(0);
    expect(shown(HERO_HEIGHT - VIEW)[1]).toBe(0);
  });
  test("the opening text is still fully shown once the particles have condensed into the core", () => {
    const condensed = FIRST_TOP / 2;
    expect(coreMorph(heroScroll(condensed, FIRST_TOP))).toBe(1);
    expect(shown(condensed)[0]).toBe(1);
  });
  test("from the opening to the skills there is never more than half a screen of scroll with no text", () => {
    let empty = 0;
    let longest = 0;
    for (let y = 0; y <= SKILLS_TOP; y += 10) {
      empty = shown(y).some((opacity) => opacity > 0) ? 0 : empty + 10;
      longest = Math.max(longest, empty);
    }
    expect(longest).toBeLessThanOrEqual(VIEW * 0.5);
  });
  test("each stop's text is fully shown when its screen arrives", () => {
    ANCHORS.forEach((anchor, i) => expect(shown(anchor.top)[i + 1]).toBe(1));
  });
});

describe("removed pipeline content", () => {
  test("portfolio.json has no pipeline block or About statement", () => {
    expect(portfolio).not.toHaveProperty("pipeline");
    expect(portfolio.profile).not.toHaveProperty("statement");
  });
  test("the hero shows the three quote lines the user gave", () => {
    expect(portfolio.profile.thought).toEqual([
      "Agents that reason.",
      "Pipelines that don't break.",
      "Models that earn their keep.",
    ]);
    expect(portfolio.profile.role).toBe("AI / ML Engineer");
  });
  test("the hero renders no experience length, links or paragraph", () => {
    const hero = readFileSync(join(import.meta.dir, "../components/HeroSection.tsx"), "utf8");
    expect(hero).not.toMatch(/Duration|careerStart|SocialLinks|statement|bio|tagline/);
  });
});

describe("company nebula screen", () => {
  test("it shows the company, role and location the user gave", () => {
    expect(portfolio.profile.company).toBe("6D Technologies");
    expect(portfolio.profile.role).toBe("AI / ML Engineer");
    expect(portfolio.profile.location).toBeTruthy();
  });
  test("experience length is computed from careerStart, never typed in", () => {
    const section = readFileSync(
      join(import.meta.dir, "../components/space/CompanySection.tsx"),
      "utf8",
    );
    expect(section).toMatch(/<Duration start=\{profile\.careerStart\}/);
    expect(section).not.toMatch(/\d+\s*(yrs?|years?)/);
  });
});

import { railActive, railProgress, railStops } from "../lib/rail";
describe("progress rail", () => {
  const projects = ["a", "b", "c", "d", "e"].map((id) => ({ id, title: `Project ${id}` }));
  test("it has one marker per stop: hero, company, the five projects, skills, contact", () => {
    expect(railStops(projects, true).map((stop) => stop.id)).toEqual([
      "home",
      "company",
      "stop-a",
      "stop-b",
      "stop-c",
      "stop-d",
      "stop-e",
      "skills",
      "contact",
    ]);
  });
  test("without the 3D scene the projects share one marker", () => {
    expect(railStops(projects, false).map((stop) => stop.id)).toEqual([
      "home",
      "company",
      "projects",
      "skills",
      "contact",
    ]);
  });
  test("the rail fills evenly from marker to marker and is full at the last", () => {
    const tops = [0, 1000, 3000];
    expect(railProgress(0, tops)).toBe(0);
    expect(railProgress(500, tops)).toBe(0.25);
    expect(railProgress(1000, tops)).toBe(0.5);
    expect(railProgress(2000, tops)).toBe(0.75);
    expect(railProgress(3000, tops)).toBe(1);
    expect(railProgress(9000, tops)).toBe(1);
  });
  test("the current marker is the last screen that reached the middle of the window", () => {
    const tops = [0, 1000, 3000];
    expect(railActive(0, tops, 800)).toBe(0);
    expect(railActive(700, tops, 800)).toBe(1);
    expect(railActive(2500, tops, 800)).toBe(1);
    expect(railActive(2600, tops, 800)).toBe(2);
  });
});
