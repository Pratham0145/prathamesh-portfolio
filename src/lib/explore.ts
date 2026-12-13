import * as THREE from "three";

/**
 * Explore mode: after the scrolled tour, the visitor can fly the camera freely about the space: drag to look, W A S D
 * (or the arrow keys) to move, Q and E for down and up, the wheel or a pinch to glide forward and back. The camera starts
 * from wherever the tour had it, stays inside a box around the tour, and eases back to the tour on exit.
 */
type Listener = () => void;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((listener) => listener());

const PITCH_LIMIT = 1.35;
const SPEED = 4.2;
const SPEED_FAST = 2.6;

export const explore = {
  active: false,
  /** Set once the free camera has been placed on the tour's pose. */
  ready: false,
  /** 0 = on the tour, 1 = flying freely (eased each frame). */
  blend: 0,
  position: new THREE.Vector3(),
  yaw: 0,
  pitch: 0,
  velocity: new THREE.Vector3(),
  /** Forward distance still to glide, from the wheel or a pinch. */
  glide: 0,
  keys: new Set<string>(),
};

export function subscribeExplore(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export const getExploreActive = () => explore.active;

export function enterExplore() {
  if (explore.active) return;
  explore.active = true;
  explore.ready = false;
  explore.glide = 0;
  emit();
}

export function exitExplore() {
  if (!explore.active) return;
  explore.active = false;
  explore.keys.clear();
  explore.velocity.set(0, 0, 0);
  explore.glide = 0;
  emit();
}

/** Turns the view by a drag of `dx`, `dy` pixels. */
export function lookExplore(dx: number, dy: number) {
  explore.yaw -= dx * 0.0045;
  explore.pitch = THREE.MathUtils.clamp(explore.pitch - dy * 0.0045, -PITCH_LIMIT, PITCH_LIMIT);
}

/** Glides the camera forward by `distance` (negative: back), spread over a moment. */
export function glideExplore(distance: number) {
  explore.glide = THREE.MathUtils.clamp(explore.glide + distance, -14, 14);
}

const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const wish = new THREE.Vector3();
const aim = new THREE.Vector3();

function axes() {
  const cosPitch = Math.cos(explore.pitch);
  forward.set(
    -Math.sin(explore.yaw) * cosPitch,
    Math.sin(explore.pitch),
    -Math.cos(explore.yaw) * cosPitch,
  );
  right.set(Math.cos(explore.yaw), 0, -Math.sin(explore.yaw));
}

/**
 * Called every frame by the camera rig, after it has put the camera and its look-at point on the tour: moves the free
 * camera by the visitor's input and blends the view in toward it (or back out). Returns how far it is blended in, 0 to 1.
 */
export function applyExplore(
  camera: THREE.PerspectiveCamera,
  look: THREE.Vector3,
  rawDelta: number,
  bounds: THREE.Box3,
): number {
  const dt = Math.min(rawDelta, 0.05);
  if (explore.active && !explore.ready) {
    // Start the free camera exactly where the tour has it, looking where the tour looks.
    aim.copy(look).sub(camera.position).normalize();
    explore.position.copy(camera.position);
    explore.yaw = Math.atan2(-aim.x, -aim.z);
    explore.pitch = Math.asin(THREE.MathUtils.clamp(aim.y, -1, 1));
    explore.velocity.set(0, 0, 0);
    explore.ready = true;
  }
  explore.blend += ((explore.active ? 1 : 0) - explore.blend) * (1 - Math.exp(-4 * dt));
  if (!explore.ready) return 0;
  if (!explore.active && explore.blend < 0.003) {
    explore.ready = false;
    explore.blend = 0;
    return 0;
  }

  if (explore.active) {
    axes();
    const keys = explore.keys;
    const has = (...names: string[]) => names.some((name) => keys.has(name));
    wish.set(0, 0, 0);
    if (has("w", "arrowup")) wish.add(forward);
    if (has("s", "arrowdown")) wish.sub(forward);
    if (has("d", "arrowright")) wish.add(right);
    if (has("a", "arrowleft")) wish.sub(right);
    if (has("e", " ")) wish.y += 1;
    if (has("q")) wish.y -= 1;
    if (wish.lengthSq() > 0)
      wish.normalize().multiplyScalar(SPEED * (keys.has("shift") ? SPEED_FAST : 1));
    explore.velocity.lerp(wish, 1 - Math.exp(-8 * dt));
    explore.position.addScaledVector(explore.velocity, dt);
    const step = explore.glide * (1 - Math.exp(-8 * dt));
    explore.glide -= step;
    explore.position.addScaledVector(forward, step);
    bounds.clampPoint(explore.position, explore.position);
  }
  axes();
  const eased = THREE.MathUtils.smoothstep(explore.blend, 0, 1);
  camera.position.lerp(explore.position, eased);
  look.lerp(aim.copy(explore.position).addScaledVector(forward, 6), eased);
  return eased;
}
