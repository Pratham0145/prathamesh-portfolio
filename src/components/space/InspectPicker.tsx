import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { inspect, openInspect, type Pick } from "@/lib/inspect";

/** Elements a click on must keep doing their own job instead of opening an object. */
const INTERACTIVE = "a,button,input,textarea,select,summary,label,[data-no-pick],[role=dialog]";

function drawn(object: THREE.Object3D | null) {
  for (let node = object; node; node = node.parent) if (!node.visible) return false;
  return true;
}

/**
 * Lives inside the Canvas. The canvas sits behind the page and takes no pointer events, so this listens on the window
 * and finds the object under the pointer itself: it sets the hover glow, and a click on one opens inspect mode.
 */
export function InspectPicker() {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const down = useRef<{ x: number; y: number } | null>(null);
  const dirty = useRef(false);
  const frames = useRef(0);
  const shape = useRef(size);
  shape.current = size;

  const pickAt = useRef((x: number, y: number): Pick | null => null);
  pickAt.current = (x, y) => {
    const { width, height } = shape.current;
    ndc.set((x / width) * 2 - 1, -(y / height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const objects = [...inspect.pickables].filter(drawn);
    for (const hit of raycaster.intersectObjects(objects, true)) {
      for (let node: THREE.Object3D | null = hit.object; node; node = node.parent) {
        const pick = node.userData.pick as Pick | undefined;
        if (pick) return pick;
      }
    }
    return null;
  };

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const move = (event: PointerEvent) => {
      if (!fine) return;
      pointer.current = { x: event.clientX, y: event.clientY };
      dirty.current = true;
    };
    const leave = () => {
      pointer.current = null;
      dirty.current = true;
    };
    const press = (event: PointerEvent) => {
      down.current = { x: event.clientX, y: event.clientY };
    };
    const click = (event: MouseEvent) => {
      if (inspect.target) return;
      const element = event.target instanceof Element ? event.target : null;
      if (element?.closest(INTERACTIVE)) return;
      if (window.getSelection()?.toString()) return;
      const start = down.current;
      if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) return;
      const hit = pickAt.current(event.clientX, event.clientY);
      if (hit) openInspect(hit);
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    window.addEventListener("click", click);
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("click", click);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.body.style.cursor = "";
      inspect.hoverId = null;
    };
  }, []);

  useFrame(() => {
    if (inspect.target) {
      if (inspect.hoverId) inspect.hoverId = null;
      return;
    }
    // Re-check now and then while the camera flies past a still pointer.
    frames.current += 1;
    if (!dirty.current && frames.current % 12 !== 0) return;
    dirty.current = false;
    const spot = pointer.current;
    const hit = spot ? pickAt.current(spot.x, spot.y) : null;
    const id = hit?.id ?? null;
    if (id !== inspect.hoverId) {
      inspect.hoverId = id;
      document.body.style.cursor = id ? "pointer" : "";
    }
  });
  return null;
}
