import { useEffect, useRef, type RefObject } from "react";
import type * as THREE from "three";
import { inspect, type Pick } from "@/lib/inspect";

/**
 * Makes an object in the scene clickable: registers it (its group must carry a hit area, a mesh flagged
 * `userData.proxy`) with the `Pick` it opens. Pass the pick through a ref-stable object.
 */
export function usePickable(root: RefObject<THREE.Object3D | null>, pick: () => Pick | null) {
  const read = useRef(pick);
  read.current = pick;
  useEffect(() => {
    const object = root.current;
    if (!object) return;
    Object.defineProperty(object.userData, "pick", {
      configurable: true,
      enumerable: false,
      get: () => read.current(),
    });
    inspect.pickables.add(object);
    return () => {
      inspect.pickables.delete(object);
      delete object.userData.pick;
    };
  }, [root]);
}
