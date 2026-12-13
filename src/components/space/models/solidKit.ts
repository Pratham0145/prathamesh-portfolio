import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { inspect } from "@/lib/inspect";
import { usePickable } from "../usePickable";

const UP = new THREE.Vector3(0, 1, 0);
const along = new THREE.Vector3();

/** Stretches a unit-height cylinder (standing along Y) so it runs from `a` to `b`, `thickness` wide. */
export function stretch(object: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, thickness = 1) {
  along.subVectors(b, a);
  const length = along.length();
  object.position.copy(a).addScaledVector(along, 0.5);
  if (length > 1e-6) object.quaternion.setFromUnitVectors(UP, along.divideScalar(length));
  object.scale.set(thickness, length, thickness);
}

/**
 * What every solid project model shares: the groups (`root` is what the camera frames, `pivot` is what a drag turns),
 * an invisible hit area for clicks, and a hover glow amount that eases toward 1 while the pointer is over the model.
 */
export function useSolidShell(options: {
  id: string;
  title?: string;
  subtitle?: string;
  fallback: string;
  radius: number;
}) {
  const { id, title, subtitle, fallback, radius } = options;
  const root = useRef<THREE.Group>(null);
  const pivot = useRef<THREE.Group>(null);
  const hover = useRef(0);
  const hit = useMemo(
    () => ({
      geometry: new THREE.SphereGeometry(radius, 12, 8),
      material: new THREE.MeshBasicMaterial({ visible: false }),
    }),
    [radius],
  );
  usePickable(root, () =>
    root.current && pivot.current
      ? {
          id,
          title: title ?? fallback,
          subtitle,
          pivot: pivot.current,
          frame: root.current,
        }
      : null,
  );
  useEffect(
    () => () => {
      hit.geometry.dispose();
      hit.material.dispose();
    },
    [hit],
  );
  /** Call once a frame: eases and returns the hover amount, 0 to 1. */
  const lift = (dt: number) => {
    hover.current += ((inspect.hoverId === id ? 1 : 0) - hover.current) * (1 - Math.exp(-9 * dt));
    return hover.current;
  };
  return { root, pivot, hit, lift };
}

/** Frees every geometry in `parts` when the model goes away. */
export function useDisposeGeometries(parts: Record<string, unknown>) {
  useEffect(
    () => () => {
      Object.values(parts).forEach((entry) => {
        if (entry instanceof THREE.BufferGeometry) entry.dispose();
      });
    },
    [parts],
  );
}

/** A point at share `u` (0 to 1) of a polyline's length. */
export function pointAlong(points: THREE.Vector3[], u: number, out: THREE.Vector3): THREE.Vector3 {
  const lengths = points.slice(1).map((point, i) => point.distanceTo(points[i] ?? point));
  let left = u * lengths.reduce((sum, length) => sum + length, 0);
  for (let i = 0; i < lengths.length; i += 1) {
    const length = lengths[i] ?? 0;
    const a = points[i];
    const b = points[i + 1];
    if (!a || !b) break;
    if (left <= length || i === lengths.length - 1) {
      return out.lerpVectors(a, b, length ? Math.min(1, left / length) : 0);
    }
    left -= length;
  }
  return out;
}

/** A tube along a polyline with sharp corners. */
export function polylineTube(points: THREE.Vector3[], radius: number): THREE.TubeGeometry {
  const path = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    if (a && b) path.add(new THREE.LineCurve3(a, b));
  }
  return new THREE.TubeGeometry(path, Math.max(8, (points.length - 1) * 14), radius, 6, false);
}
