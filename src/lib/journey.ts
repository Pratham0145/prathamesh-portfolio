/** Pure maths for the home page's flight through space: the camera waypoints and how page scroll maps onto them. */
export type Vec3 = [number, number, number];

/** Camera waypoints, in flight order: the opening, the company nebula, one stop per project, the skills constellation, then on to the contact screen at the end of the page. */
export const FLIGHT_STOPS: Vec3[] = [
  [0, 0, 8],
  [-5, 1.5, -14],
  [-12, 0.5, -32],
  [-17, 6, -54],
  [-9, 11, -76],
  [3, 8, -98],
  [12, 2, -120],
  [14, -2, -141],
  [4, -3, -163],
  [-10, 2, -189],
  [-14, 8, -215],
  [-2, 4, -241],
];
/** Flight progress (0 to 1) at which the camera is at waypoint `stop`. */
export const stopAt = (stop: number) => stop / (FLIGHT_STOPS.length - 1);

/** Waypoint inside the company nebula: the first stop after the opening. */
export const COMPANY_STOP = 2;
/** Flight progress at which the camera is inside the company nebula. */
export const COMPANY_AT = stopAt(COMPANY_STOP);
/** Screens the camera waits inside the company nebula before flying on. */
export const COMPANY_HOLD = 0.7;

/** Waypoints where a project's model floats, in project order: clear of the nebula before and the skills after. */
export const PROJECT_STOPS = [4, 5, 6, 7, 8] as const;
/** Screens the camera waits at a project before flying on. */
export const PROJECT_HOLD = 0.7;

/** Waypoint in front of the skills constellation, straight after the last project: the last stop before the flight runs on to the contact screen. */
export const SKILLS_STOP = 9;
export const SKILLS_AT = stopAt(SKILLS_STOP);
export const SKILLS_HOLD = 0.8;

/** Length of the opening screen, in screens: its text stays pinned while the particles condense. */
export const HERO_SCREENS = 2.2;
/** Length of every stop's screen (company, projects, skills), in screens. */
export const STOP_SCREENS = 2;
/**
 * Share of a screen by which each stop's screen slides up under the one before it, so the next text starts to appear
 * soon after the previous one has gone: the scroll with no stop text is 1 - STOP_OVERLAP - TEXT_FADE of a screen.
 */
export const STOP_OVERLAP = 0.45;
/** Inline size for a stop's screen with the 3D scene. */
export const stopScreenStyle = {
  minHeight: `${STOP_SCREENS * 100}vh`,
  marginTop: `-${STOP_OVERLAP * 100}vh`,
};

/** Share of the opening screen's scroll during which the camera stays put while the particles condense. */
export const HERO_HOLD = 0.6;
/** Share of the opening screen's scroll by which the particles have condensed into the core. */
const MORPH_END = 0.5;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** How far the opening screen has been scrolled, 0 to 1. `firstTop` is the page offset where the first stop's screen begins. */
export function heroScroll(scrolled: number, firstTop: number): number {
  return clamp01(scrolled / Math.max(1, firstTop));
}

const smooth = (n: number) => {
  const t = clamp01(n);
  return t * t * (3 - 2 * t);
};

/** A screen of the page tied to a point of the flight. */
export interface FlightAnchor {
  /** Page offset where the screen begins. */
  top: number;
  /** Flight progress the camera has when the screen arrives. */
  at: number;
  /** Screens the camera waits there before flying on. */
  hold: number;
}

/**
 * Flight progress for a page scroll offset. `anchors` are the stop screens in page order: the camera holds at the
 * opening, eases to each stop as its screen arrives, waits there for its hold, eases on to the next, and after the
 * last one moves evenly to 1 at the end of the page (`end` = last scroll offset).
 */
export function flightProgress(
  scrolled: number,
  anchors: FlightAnchor[],
  end: number,
  viewport: number,
): number {
  const first = anchors[0];
  if (!first) return end > 0 ? clamp01(scrolled / end) : 0;
  if (scrolled <= first.top) {
    return smooth((heroScroll(scrolled, first.top) - HERO_HOLD) / (1 - HERO_HOLD)) * first.at;
  }
  let current = first;
  for (let i = 0; i < anchors.length; i += 1) {
    current = anchors[i] ?? current;
    const next = anchors[i + 1];
    const leave = current.top + viewport * current.hold;
    if (scrolled <= leave) return current.at;
    if (!next) {
      if (end <= leave) return current.at;
      return current.at + (1 - current.at) * clamp01((scrolled - leave) / (end - leave));
    }
    const arrive = Math.max(leave, next.top);
    if (scrolled <= arrive) {
      return current.at + (next.at - current.at) * smooth((scrolled - leave) / (arrive - leave));
    }
  }
  return current.at;
}

/** Shape of the opening particles for a hero scroll: 0 = scattered cloud, 1 = condensed into the glowing core. */
export function coreMorph(hero: number): number {
  return clamp01(hero / MORPH_END);
}

/** Share of a screen of scroll over which a stop's text fades in or out. */
export const TEXT_FADE = 0.3;

/**
 * Opacity of a stop's pinned text for a page scroll offset. `top` and `height` are its screen's offset and height.
 * It fades in just before its screen arrives and is fully gone when its pin ends, a whole screen before the next
 * text starts to appear, so two stop texts are never shown together. The opening text starts fully shown.
 */
export function stopTextOpacity(
  scrolled: number,
  top: number,
  height: number,
  viewport: number,
  opening = false,
): number {
  const fade = Math.max(1, viewport * TEXT_FADE);
  const pinEnd = top + height - viewport;
  const fadeIn = opening ? 1 : clamp01((scrolled - (top - fade)) / fade);
  return Math.min(fadeIn, clamp01((pinEnd - scrolled) / fade));
}
