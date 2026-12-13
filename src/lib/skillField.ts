import { FLIGHT_STOPS, type Vec3 } from "./journey";
import { CATEGORY_ORDER, categoryOf } from "./toolCategories";

/** Depth layers of the floating skill logos: how far from the flight path, world size, brightness and drift. */
export const SKILL_LAYERS = [
  { near: 4, far: 8, size: 0.7, opacity: 0.9, drift: 1 },
  { near: 9, far: 16, size: 1.1, opacity: 0.6, drift: 0.65 },
  { near: 18, far: 30, size: 1.7, opacity: 0.38, drift: 0.35 },
] as const;

/** How many logos float in the scene: fewer on phones. */
export const SKILL_BUDGET = { full: 48, lite: 10 } as const;
/** Logos keep this far (as a share of a leg) from the waypoints, so they float between stops, not on them. */
export const STOP_CLEARANCE = 0.2;

export interface SkillStar {
  name: string;
  /** Flight progress of the path point the logo floats around. */
  t: number;
  /** Offset from that path point. */
  offset: Vec3;
  layer: number;
  /** 0 to 1, shifts its drift and turn. */
  phase: number;
  /** Index of the home hue for its category, or null for a neutral tint. */
  hue: number | null;
}

/** A tool's tint: each category takes its own skill hue in order, anything uncategorised stays neutral. */
export function skillHue(name: string, hues = CATEGORY_ORDER.length): number | null {
  const category = categoryOf(name);
  const index = CATEGORY_ORDER.findIndex((item) => item === category);
  return index >= 0 && index < hues ? index : null;
}

/** Repeatable pseudo-random number in 0..1 for item `i`, stream `k`. */
const seeded = (i: number, k: number) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Where each skill logo floats: spread over the legs of the flight, away from the stops, in three depth layers.
 * On desktop the list repeats (up to three times) until the budget is filled; phones get each logo once, up to their smaller budget.
 */
export function layoutSkills(names: string[], lite: boolean): SkillStar[] {
  if (!names.length) return [];
  const legs = FLIGHT_STOPS.length - 1;
  const count = lite
    ? Math.min(names.length, SKILL_BUDGET.lite)
    : Math.min(names.length * 3, SKILL_BUDGET.full);
  const stars: SkillStar[] = [];
  for (let i = 0; i < count; i += 1) {
    const name = names[i % names.length] ?? "";
    const layer = i % SKILL_LAYERS.length;
    const depth = SKILL_LAYERS[layer] ?? SKILL_LAYERS[0];
    // Legs are filled in a shuffled order so neighbours in the list are not neighbours in space.
    const leg = (i * 5 + Math.floor(seeded(i, 1) * 2)) % legs;
    const along = STOP_CLEARANCE + seeded(i, 2) * (1 - STOP_CLEARANCE * 2);
    const angle = seeded(i, 3) * Math.PI * 2;
    const lift = (seeded(i, 4) - 0.5) * 1.2;
    const distance = depth.near + seeded(i, 5) * (depth.far - depth.near);
    const flat = Math.sqrt(Math.max(0, 1 - lift * lift * 0.5));
    stars.push({
      name,
      t: (leg + along) / legs,
      offset: [
        Math.cos(angle) * flat * distance,
        lift * distance * 0.6,
        Math.sin(angle) * flat * distance,
      ],
      layer,
      phase: seeded(i, 6),
      hue: skillHue(name),
    });
  }
  return stars;
}

/** The skills constellation: how many logos each category shows, how far ahead of the camera it floats at its stop, and the largest logo. */
export const CONSTELLATION = { full: 8, lite: 3, distance: 9, maxSize: 1.2 } as const;
const HALF_VIEW = Math.tan((22.5 * Math.PI) / 180);
/** Room, in world units, for a category name above its logos, a logo's name under it, and the space between categories. */
const LABEL_ROW = 0.42;
const NAME_ROW = 0.32;
const GAP = 0.3;

export interface SkillCluster {
  /** Centre of the category's block (its name and logos), right and up of the middle of the view. */
  centre: [number, number];
  /** Half its width and height. */
  half: [number, number];
  /** Where the category name goes: above its logos. */
  label: [number, number];
  hue: number | null;
}
export interface ConstellationStar {
  name: string;
  /** Index of its category. */
  group: number;
  /** Right, up and ahead of the camera at the skills stop. */
  offset: Vec3;
  size: number;
  phase: number;
  hue: number | null;
}

/**
 * The skills constellation as the camera sees it at its stop: one block of logos per category, laid out so the whole
 * group fills the view under the heading (`reserve` = the share of the view's height the heading takes). The split
 * into columns of categories and rows of logos is the one that gives the largest logos for the screen shape.
 * Phones get fewer logos and no room for logo names.
 */
export function layoutConstellation(
  groups: string[][],
  lite: boolean,
  aspect: number,
  reserve = 0.16,
  hues = CATEGORY_ORDER.length,
): { clusters: SkillCluster[]; stars: ConstellationStar[] } {
  const halfHeight = HALF_VIEW * CONSTELLATION.distance;
  const halfWidth = halfHeight * aspect;
  const left = -halfWidth * 0.9;
  const width = halfWidth * 1.8;
  const top = halfHeight * (1 - reserve * 2);
  // Phones keep the bottom clear for the "skip the animation" link.
  const height = top + halfHeight * (lite ? 0.84 : 0.9);
  const perGroup = lite ? CONSTELLATION.lite : CONSTELLATION.full;
  const shown = groups.map((names) => names.slice(0, perGroup));
  const most = Math.max(1, ...shown.map((names) => names.length));
  const nameRow = lite ? 0 : NAME_ROW;

  let best = { size: 0, columns: 1, perRow: 1, boxWidth: width, boxHeight: height };
  for (let columns = 1; columns <= Math.max(1, groups.length); columns += 1) {
    const rows = Math.ceil(groups.length / columns);
    const boxWidth = (width - GAP * (columns - 1)) / columns;
    const boxHeight = (height - GAP * (rows - 1)) / rows;
    for (let perRow = 1; perRow <= most; perRow += 1) {
      const logoRows = Math.ceil(most / perRow);
      const size = Math.min(
        (boxWidth / perRow) * 0.86,
        (boxHeight - LABEL_ROW) / logoRows - nameRow,
        CONSTELLATION.maxSize,
      );
      if (size > best.size + 1e-9) best = { size, columns, perRow, boxWidth, boxHeight };
    }
  }
  const { size, columns, perRow, boxWidth, boxHeight } = best;
  const pitchX = Math.min(boxWidth / perRow, size * 1.3);
  const pitchY = size + nameRow + 0.08;
  // Every block starts at the same height in its row, with the tallest one centred in the room it has.
  const tallest = LABEL_ROW + Math.ceil(most / perRow) * pitchY;

  const clusters: SkillCluster[] = [];
  const stars: ConstellationStar[] = [];
  shown.forEach((names, g) => {
    const x = left + (boxWidth + GAP) * (g % columns) + boxWidth / 2;
    const y = top - (boxHeight + GAP) * Math.floor(g / columns) - boxHeight / 2;
    const hue = g < hues ? g : null;
    const logoRows = Math.ceil(names.length / perRow);
    const blockHeight = LABEL_ROW + logoRows * pitchY;
    const blockTop = y + tallest / 2;
    clusters.push({
      centre: [x, blockTop - blockHeight / 2],
      half: [(Math.min(perRow, Math.max(1, names.length)) * pitchX) / 2, blockHeight / 2],
      label: [x, blockTop - LABEL_ROW / 2],
      hue,
    });
    names.forEach((name, j) => {
      const row = Math.floor(j / perRow);
      const inRow = Math.min(perRow, names.length - row * perRow);
      stars.push({
        name,
        group: g,
        offset: [
          x + ((j % perRow) - (inRow - 1) / 2) * pitchX,
          blockTop - LABEL_ROW - row * pitchY - size / 2,
          (seeded(g * 31 + j, 7) - 0.5) * 0.5,
        ],
        size,
        phase: seeded(g * 31 + j, 8),
        hue,
      });
    });
  });
  return { clusters, stars };
}
