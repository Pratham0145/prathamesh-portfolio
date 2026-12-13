import { useLayoutEffect, useRef, type ReactNode } from "react";
import type * as THREE from "three";
import { REFLECTED_LAYER } from "./sceneLayers";

/** Marks everything inside it as something the floor mirrors. */
export function Reflected({ children }: { children: ReactNode }) {
  const group = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    group.current?.traverse((object) => object.layers.enable(REFLECTED_LAYER));
  }, []);
  return <group ref={group}>{children}</group>;
}
