import { FLIGHT_STOPS, PROJECT_STOPS, stopAt } from "./journey";
import { isModelScene, type ModelScene, type SceneType } from "./scenes";

/** Where a project's model floats on the flight, and which home hue it takes. */
export interface StopSpot {
  scene: ModelScene;
  /** Waypoint index in FLIGHT_STOPS. */
  stop: number;
  /** Flight progress at that waypoint. */
  at: number;
  /** Index of the layer hue. */
  hue: number;
}
export interface ProjectStop<T> extends StopSpot {
  project: T;
}

/** The projects that get a stop: those whose scene has a model, in order, one per free project waypoint. */
export function projectStops<T extends { scene: SceneType }>(projects: T[]): ProjectStop<T>[] {
  const stops: ProjectStop<T>[] = [];
  for (const project of projects) {
    const stop = PROJECT_STOPS[stops.length];
    if (stop === undefined) break;
    if (!isModelScene(project.scene)) continue;
    stops.push({ project, scene: project.scene, stop, at: stopAt(stop), hue: stops.length });
  }
  return stops;
}

/** Flight progress either side of a stop over which its model is in sight: under half the gap between two stops, so only one model is ever drawn. */
export const STOP_REACH = 0.45 / (FLIGHT_STOPS.length - 1);

/** How much of a stop's model is shown at a flight progress: 0 = hidden, 1 = full size. */
export function stopShown(progress: number, at: number): number {
  const t = Math.min(1, Math.max(0, (STOP_REACH - Math.abs(progress - at)) / (STOP_REACH * 0.5)));
  return t * t * (3 - 2 * t);
}

/** How close the camera is to a stop: 0 = away, 1 = right at it. */
export function stopNear(progress: number, at: number): number {
  return Math.min(1, Math.max(0, 1 - Math.abs(progress - at) / (STOP_REACH * 0.4)));
}
