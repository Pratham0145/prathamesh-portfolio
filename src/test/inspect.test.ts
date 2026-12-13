import { beforeEach, describe, expect, test } from "bun:test";
import * as THREE from "three";
import {
  ZOOM_RANGE,
  applyInspect,
  closeInspect,
  dragInspect,
  inspect,
  openInspect,
  zoomInspect,
} from "@/lib/inspect";

function solid(radius: number, at: [number, number, number]) {
  const frame = new THREE.Group();
  const pivot = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 6));
  // A hit area must not count toward the framed size.
  const proxy = new THREE.Mesh(new THREE.SphereGeometry(radius * 5, 8, 6));
  proxy.userData.proxy = true;
  pivot.add(mesh);
  frame.add(pivot, proxy);
  frame.position.set(...at);
  return { frame, pivot };
}

describe("inspect mode", () => {
  beforeEach(() => {
    closeInspect();
    inspect.last = null;
    inspect.blend = 0;
    inspect.yaw = 0;
    inspect.pitch = 0;
    inspect.yawVelocity = 0;
    inspect.pitchVelocity = 0;
    inspect.zoom = 1;
  });

  test("opening measures only the drawn parts and closing keeps the turn to unwind", () => {
    const { frame, pivot } = solid(0.5, [2, 0, 0]);
    openInspect({ id: "a", title: "A", pivot, frame });
    expect(inspect.target?.radius).toBeCloseTo(0.6, 1);
    dragInspect(100, 5000);
    expect(Math.abs(inspect.pitch)).toBeLessThan(1.3);
    closeInspect();
    expect(inspect.target).toBeNull();
    expect(Math.abs(inspect.yaw)).toBeLessThanOrEqual(Math.PI);
    // Reset for the next test.
    inspect.last = null;
    inspect.blend = 0;
    inspect.yaw = 0;
    inspect.pitch = 0;
  });

  test("zoom stays within its range", () => {
    inspect.zoom = 1;
    zoomInspect(100);
    expect(inspect.zoom).toBe(ZOOM_RANGE.max);
    zoomInspect(0.00001);
    expect(inspect.zoom).toBe(ZOOM_RANGE.min);
    inspect.zoom = 1;
  });

  test("the camera blends toward the object and stays on the tour otherwise", () => {
    const camera = new THREE.PerspectiveCamera(45, 1.8, 0.1, 100);
    camera.position.set(0, 0, 10);
    const look = new THREE.Vector3(0, 0, 0);
    expect(applyInspect(camera, look, 0.016)).toBe(0);
    expect(camera.position.z).toBe(10);

    const { frame, pivot } = solid(0.5, [3, 0, 0]);
    openInspect({ id: "b", title: "B", pivot, frame });
    let blended = 0;
    for (let i = 0; i < 120; i += 1) {
      camera.position.set(0, 0, 10);
      look.set(0, 0, 0);
      blended = applyInspect(camera, look, 0.016);
    }
    expect(blended).toBeGreaterThan(0.9);
    // Close to the object now, and looking at it.
    expect(camera.position.distanceTo(new THREE.Vector3(3, 0, 0))).toBeLessThan(4);
    expect(look.x).toBeGreaterThan(2.5);

    closeInspect();
    for (let i = 0; i < 400; i += 1) {
      camera.position.set(0, 0, 10);
      look.set(0, 0, 0);
      applyInspect(camera, look, 0.016);
    }
    expect(inspect.last).toBeNull();
    expect(camera.position.z).toBe(10);
    expect(pivot.rotation.y).toBe(0);
  });
});
