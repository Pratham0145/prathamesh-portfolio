import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const SPIN = 0.1;
const TILT = 0.2;
const PARALLAX = 0.0008;

function NeuralSphere() {
  const group = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const viewport = useThree((state) => state.viewport);

  const palette = useMemo(() => {
    const styles = getComputedStyle(document.documentElement);
    return {
      ink: styles.getPropertyValue("--foreground").trim(),
      accent: styles.getPropertyValue("--primary").trim(),
    };
  }, []);

  const geometry = useMemo(() => {
    const source = new THREE.IcosahedronGeometry(1.45, 2);
    const positions = source.getAttribute("position");
    const unique = new Map<string, THREE.Vector3>();
    for (let i = 0; i < positions.count; i += 1) {
      const point = new THREE.Vector3().fromBufferAttribute(positions, i);
      const key = [point.x, point.y, point.z].map((n) => n.toFixed(4)).join(":");
      if (!unique.has(key)) unique.set(key, point);
    }
    const nodes = [...unique.values()];
    const accentNodes = nodes.filter((_, i) => i % 17 === 0);
    const regularNodes = nodes.filter((_, i) => i % 17 !== 0);
    const toGeometry = (points: THREE.Vector3[]) => {
      const result = new THREE.BufferGeometry();
      result.setAttribute("position", new THREE.Float32BufferAttribute(points.flatMap((p) => [p.x, p.y, p.z]), 3));
      return result;
    };
    const wire = new THREE.WireframeGeometry(source);
    source.dispose();
    return { wire, regular: toGeometry(regularNodes), accent: toGeometry(accentNodes) };
  }, []);

  useEffect(() => () => {
    geometry.wire.dispose();
    geometry.regular.dispose();
    geometry.accent.dispose();
  }, [geometry]);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const outer = group.current;
    const sphere = inner.current;
    if (!outer || !sphere) return;
    sphere.rotation.y += SPIN * dt;
    sphere.rotation.x += SPIN * 0.22 * dt;
    const easing = 1 - Math.exp(-3 * dt);
    outer.rotation.x += (pointer.current.y * TILT - outer.rotation.x) * easing;
    outer.rotation.z += (-pointer.current.x * TILT * 0.35 - outer.rotation.z) * easing;
    const targetY = window.scrollY * PARALLAX;
    outer.position.y += (targetY - outer.position.y) * easing;
  });

  const scale = Math.min(0.65, viewport.width / 12);

  return (
    <group ref={group} position={[viewport.width * 0.47, 0, 0]} scale={scale}>
      <group ref={inner}>
        <lineSegments geometry={geometry.wire}>
          <lineBasicMaterial color={palette.ink} transparent opacity={0.62} />
        </lineSegments>
        <points geometry={geometry.regular}>
          <pointsMaterial color={palette.ink} size={0.035} sizeAttenuation transparent opacity={0.9} />
        </points>
        <points geometry={geometry.accent}>
          <pointsMaterial color={palette.accent} size={0.075} sizeAttenuation />
        </points>
      </group>
    </group>
  );
}

export default function ModelCanvas() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const onVisibility = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return (
    <Canvas
      frameloop={visible ? "always" : "never"}
      camera={{ position: [0, 0, 6], fov: 40 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
      onCreated={() => document.querySelector("[data-model-background]")?.setAttribute("data-scene-ready", "true")}
    >
      <NeuralSphere />
    </Canvas>
  );
}
