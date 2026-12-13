import * as THREE from "three";
import { COMPANY_STOP, FLIGHT_STOPS } from "@/lib/journey";

const VIEW_DISTANCE = 8;
const points = FLIGHT_STOPS.map((p) => new THREE.Vector3(...p));

/** The company nebula: a cloud the camera flies into, centred a little ahead of its waypoint. */
export const COMPANY_RADIUS = 24;
export const COMPANY_CENTER = (() => {
  const stop = points[COMPANY_STOP] ?? new THREE.Vector3();
  const ahead = (points[COMPANY_STOP + 1] ?? stop).clone().sub(points[COMPANY_STOP - 1] ?? stop);
  return ahead.normalize().multiplyScalar(10).add(stop);
})();

export const cameraCurve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.5);
/** Point the camera faces at each waypoint: the opening object, otherwise straight along the path. */
export const focusPoints = points.map((p, i) => {
  if (i === 0) return new THREE.Vector3(p.x, p.y, p.z - VIEW_DISTANCE);
  const ahead = (points[i + 1] ?? p).clone().sub(points[i - 1] ?? p);
  return ahead.normalize().multiplyScalar(VIEW_DISTANCE).add(p);
});
export const focusCurve = new THREE.CatmullRomCurve3(focusPoints, false, "catmullrom", 0.5);
export const SEGMENTS = points.length - 1;

/** Where an object sits relative to its focus point: right of the text on wide screens, above it on tall ones. */
export function objectOffset(aspect: number): { offset: [number, number, number]; scale: number } {
  if (aspect < 0.9) return { offset: [0.4, 1.5, 0], scale: 0.58 };
  const halfWidth = Math.tan(THREE.MathUtils.degToRad(22.5)) * VIEW_DISTANCE * aspect;
  return { offset: [Math.min(3.4, halfWidth * 0.46), 0, 0], scale: aspect < 1.25 ? 0.8 : 1 };
}

const WORLD_UP = new THREE.Vector3(0, 1, 0);

/** Where an object floats at waypoint `stop`, as the camera sees it there: beside the text, turned to face the camera. */
export function stopPlace(
  stop: number,
  aspect: number,
): { position: THREE.Vector3; quaternion: THREE.Quaternion; scale: number } {
  const eye = points[stop] ?? new THREE.Vector3();
  const focus = focusPoints[stop] ?? eye;
  const forward = focus.clone().sub(eye).normalize();
  const right = forward.clone().cross(WORLD_UP).normalize();
  const up = right.clone().cross(forward);
  const { offset, scale } = objectOffset(aspect);
  const position = focus
    .clone()
    .addScaledVector(right, offset[0] * 0.92)
    .addScaledVector(up, offset[1] * 0.85);
  const quaternion = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().lookAt(eye, position, up),
  );
  return { position, quaternion, scale };
}

/** The camera's own axes at waypoint `stop`: where it is, and which way is ahead, right and up. */
export function stopFrame(stop: number) {
  const eye = points[stop] ?? new THREE.Vector3();
  const forward = (focusPoints[stop] ?? eye).clone().sub(eye).normalize();
  const right = forward.clone().cross(WORLD_UP).normalize();
  return { eye, forward, right, up: right.clone().cross(forward) };
}
