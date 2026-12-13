import { useRef, type ReactNode, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/** Places an object at the flight progress `at` and shrinks it away once the camera is `reach` past it, so far objects never draw. */
export function Slot({
  at,
  reach = 0.12,
  progress,
  position,
  scale,
  children,
}: {
  at: number;
  reach?: number;
  progress: RefObject<number>;
  position: THREE.Vector3;
  scale: number;
  children: ReactNode;
}) {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!group.current) return;
    const distance = Math.abs((progress.current ?? 0) - at);
    const near = THREE.MathUtils.smoothstep(reach - distance, 0, reach * 0.3);
    group.current.visible = near > 0.001;
    group.current.scale.setScalar(scale * near);
  });
  return (
    <group ref={group} position={position}>
      {children}
    </group>
  );
}
