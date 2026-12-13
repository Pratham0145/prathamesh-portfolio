import { beforeEach, describe, expect, test } from "bun:test";
import * as THREE from "three";
import {
  applyExplore,
  enterExplore,
  exitExplore,
  explore,
  glideExplore,
  lookExplore,
} from "@/lib/explore";

const bounds = new THREE.Box3(new THREE.Vector3(-10, -10, -10), new THREE.Vector3(10, 10, 10));

function frames(camera: THREE.PerspectiveCamera, look: THREE.Vector3, count: number) {
  let blended = 0;
  for (let i = 0; i < count; i += 1) {
    // The rig puts the camera on the tour pose every frame before this runs.
    camera.position.set(0, 0, 8);
    look.set(0, 0, 0);
    blended = applyExplore(camera, look, 0.016, bounds);
  }
  return blended;
}

describe("explore mode", () => {
  beforeEach(() => {
    exitExplore();
    explore.ready = false;
    explore.blend = 0;
    explore.keys.clear();
    explore.glide = 0;
    explore.velocity.set(0, 0, 0);
  });

  test("stays on the tour until entered", () => {
    const camera = new THREE.PerspectiveCamera();
    const look = new THREE.Vector3();
    expect(frames(camera, look, 5)).toBe(0);
    expect(camera.position.z).toBe(8);
  });

  test("starts from the tour's pose and then moves with the keys", () => {
    const camera = new THREE.PerspectiveCamera();
    const look = new THREE.Vector3();
    enterExplore();
    frames(camera, look, 2);
    expect(explore.position.z).toBeCloseTo(8, 1);
    expect(explore.yaw).toBeCloseTo(0, 3);
    explore.keys.add("w");
    frames(camera, look, 90);
    // Looking down -z: forward is toward the origin.
    expect(explore.position.z).toBeLessThan(6);
    expect(camera.position.z).toBeLessThan(8);
  });

  test("looking, gliding and the bounds", () => {
    const camera = new THREE.PerspectiveCamera();
    const look = new THREE.Vector3();
    enterExplore();
    frames(camera, look, 2);
    lookExplore(-200, 5000);
    expect(Math.abs(explore.pitch)).toBeLessThan(1.4);
    expect(explore.yaw).toBeGreaterThan(0.5);
    explore.yaw = 0;
    explore.pitch = 0;
    glideExplore(500);
    frames(camera, look, 300);
    // It cannot leave the box.
    expect(explore.position.z).toBeGreaterThanOrEqual(-10);
    expect(explore.position.z).toBeLessThan(8);
  });

  test("leaving eases the camera back onto the tour", () => {
    const camera = new THREE.PerspectiveCamera();
    const look = new THREE.Vector3();
    enterExplore();
    frames(camera, look, 2);
    explore.keys.add("w");
    frames(camera, look, 60);
    exitExplore();
    frames(camera, look, 600);
    expect(explore.ready).toBe(false);
    expect(camera.position.z).toBe(8);
    expect(look.length()).toBe(0);
  });
});
