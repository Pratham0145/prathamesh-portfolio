import * as THREE from "three";

/**
 * Inspect mode: click an object in the scene and the camera flies to it; drag turns it, scroll or pinch zooms,
 * Esc or the Back button returns to the tour. The scene (Canvas) and the page's DOM share this small store.
 */

/** What a pickable object tells the scene about itself (kept on `object.userData.pick`). */
export interface Pick {
  id: string;
  title: string;
  subtitle?: string;
  /** The object the user's drag turns: an inner group, so the object's own idle motion is untouched. */
  pivot: THREE.Object3D;
  /** The object the camera frames: its world position is the centre of the view. */
  frame: THREE.Object3D;
}
export interface InspectTarget extends Pick {
  /** World radius of what is framed, measured when it was opened. */
  radius: number;
}

type Listener = () => void;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((listener) => listener());

export const ZOOM_RANGE = { min: 0.55, max: 1.8 } as const;
const PITCH_LIMIT = 1.25;

export const inspect = {
  target: null as InspectTarget | null,
  /** The target that just closed, kept until its turn has eased back to rest. */
  last: null as InspectTarget | null,
  /** 0 = on the tour, 1 = flown in to the object (eased each frame). */
  blend: 0,
  yaw: 0,
  pitch: 0,
  yawVelocity: 0,
  pitchVelocity: 0,
  zoom: 1,
  dragging: false,
  /** Id of the object under the pointer, for a glow. */
  hoverId: null as string | null,
  /** Objects that can be clicked: each carries a `Pick` in `userData.pick`. */
  pickables: new Set<THREE.Object3D>(),
};

export function subscribeInspect(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export const getInspectTarget = () => inspect.target;

/** Union of the box of every drawn mesh under `object`; meshes flagged `userData.proxy` (hit areas) are ignored. */
function measure(object: THREE.Object3D): THREE.Sphere {
  const box = new THREE.Box3();
  const part = new THREE.Box3();
  object.updateWorldMatrix(true, true);
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh) || child.userData.proxy) return;
    part.setFromObject(child);
    if (!part.isEmpty()) box.union(part);
  });
  const sphere = new THREE.Sphere();
  if (box.isEmpty()) return sphere.set(new THREE.Vector3(), 1);
  // The longest side, not the box's corners: tighter, so the object fills the view when it is turned.
  const size = box.getSize(new THREE.Vector3());
  return sphere.set(box.getCenter(new THREE.Vector3()), Math.max(size.x, size.y, size.z) * 0.6);
}

export function openInspect(pick: Pick) {
  if (inspect.target) return;
  const radius = Math.max(0.05, measure(pick.frame).radius);
  inspect.target = { ...pick, radius };
  inspect.last = inspect.target;
  inspect.yaw = 0;
  inspect.pitch = 0;
  inspect.yawVelocity = 0;
  inspect.pitchVelocity = 0;
  inspect.zoom = 1;
  inspect.hoverId = null;
  emit();
}

export function closeInspect() {
  if (!inspect.target) return;
  inspect.target = null;
  inspect.dragging = false;
  // Unwind to the nearest rest position, not back through every turn.
  inspect.yaw =
    ((((inspect.yaw + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
  emit();
}

/** Turns the object by a drag of `dx`, `dy` pixels. */
export function dragInspect(dx: number, dy: number) {
  const yaw = dx * 0.008;
  const pitch = dy * 0.008;
  inspect.yaw += yaw;
  inspect.pitch = THREE.MathUtils.clamp(inspect.pitch + pitch, -PITCH_LIMIT, PITCH_LIMIT);
  // Kept as a velocity (per second, at about 60 frames) so letting go keeps it turning a little.
  inspect.yawVelocity = yaw * 60;
  inspect.pitchVelocity = pitch * 60;
}

export function zoomInspect(factor: number) {
  inspect.zoom = THREE.MathUtils.clamp(inspect.zoom * factor, ZOOM_RANGE.min, ZOOM_RANGE.max);
}

const center = new THREE.Vector3();
const direction = new THREE.Vector3();
const end = new THREE.Vector3();

/**
 * Called every frame by the camera rig, after it has put the camera and its look-at point on the tour:
 * turns the inspected object by the user's drag and blends the camera in toward it (or back out).
 * Returns how far the camera is blended in, 0 to 1.
 */
export function applyInspect(
  camera: THREE.PerspectiveCamera,
  look: THREE.Vector3,
  rawDelta: number,
): number {
  const dt = Math.min(rawDelta, 0.05);
  const target = inspect.target;
  inspect.blend += ((target ? 1 : 0) - inspect.blend) * (1 - Math.exp(-4.5 * dt));
  const active = target ?? inspect.last;
  if (!active) return 0;

  if (!inspect.dragging) {
    inspect.yaw += inspect.yawVelocity * dt;
    inspect.pitch = THREE.MathUtils.clamp(
      inspect.pitch + inspect.pitchVelocity * dt,
      -PITCH_LIMIT,
      PITCH_LIMIT,
    );
    const damping = Math.exp(-3 * dt);
    inspect.yawVelocity *= damping;
    inspect.pitchVelocity *= damping;
  }
  if (!target) {
    const back = 1 - Math.exp(-3.5 * dt);
    inspect.yaw -= inspect.yaw * back;
    inspect.pitch -= inspect.pitch * back;
  }
  active.pivot.rotation.set(inspect.pitch, inspect.yaw, 0, "YXZ");

  if (
    !target &&
    inspect.blend < 0.003 &&
    Math.abs(inspect.yaw) < 0.003 &&
    Math.abs(inspect.pitch) < 0.003
  ) {
    active.pivot.rotation.set(0, 0, 0);
    inspect.last = null;
    inspect.blend = 0;
    return 0;
  }
  if (inspect.blend < 0.001) return 0;

  active.frame.getWorldPosition(center);
  const vertical = THREE.MathUtils.degToRad(camera.fov) / 2;
  const half = Math.min(vertical, Math.atan(Math.tan(vertical) * camera.aspect));
  const distance = (active.radius / Math.tan(half)) * 1.35 * inspect.zoom;
  direction.copy(camera.position).sub(center);
  if (direction.lengthSq() < 1e-6) direction.set(0, 0, 1);
  direction.normalize();
  end.copy(center).addScaledVector(direction, distance);
  const eased = THREE.MathUtils.smoothstep(inspect.blend, 0, 1);
  camera.position.lerp(end, eased);
  look.lerp(center, eased);
  return eased;
}
