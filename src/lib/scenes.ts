/** Kind of object a project shows as (frontmatter key: scene). */
export const SCENES = [
  "tower",
  "radar",
  "graph",
  "ribbon",
  "orb",
  "hub",
  "ledger",
  "platform",
] as const;
export type SceneType = (typeof SCENES)[number];
export const DEFAULT_SCENE: SceneType = "orb";

/** Unknown or missing values fall back to the orb. */
export function toScene(value: unknown): SceneType {
  const key = typeof value === "string" ? value.trim().toLowerCase() : "";
  return (SCENES as readonly string[]).includes(key) ? (key as SceneType) : DEFAULT_SCENE;
}

/** Scenes that have a detailed 3D model, and so a stop of their own on the flight. */
export const MODEL_SCENES = ["hub", "radar", "graph", "ledger", "platform"] as const;
export type ModelScene = (typeof MODEL_SCENES)[number];
export const isModelScene = (scene: SceneType): scene is ModelScene =>
  (MODEL_SCENES as readonly string[]).includes(scene);
