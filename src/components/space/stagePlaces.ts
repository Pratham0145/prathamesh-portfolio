import type { ModelScene } from "@/lib/scenes";

/** Flight progress either side of the opening over which its object is in sight. */
export const HERO_REACH = 0.12;
/** How far below the opening core's centre the floor lies. */
export const HERO_DROP = 1.55;
/** How far below each project model's centre the floor lies: just under its lowest part. */
export const STAGE_DROP: Record<ModelScene, number> = {
  hub: 1.7,
  radar: 1.65,
  graph: 1.5,
  ledger: 1.9,
  platform: 1.5,
};
