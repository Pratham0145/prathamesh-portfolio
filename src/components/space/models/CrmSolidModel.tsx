import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { inspect } from "@/lib/inspect";
import { usePickable } from "../usePickable";
import type { ModelProps } from "./types";
import { glowTexture, seeded } from "./parts";

const ID = "project:hub";
const TICKETS = 6;
const TILT = 0.42;
const TICKET_ORBIT = 1.5;
const BUBBLE_ORBIT = 2.05;
const CARD: [number, number, number] = [0.62, 0.42, 0.035];

/** A speech bubble with a tail and three typing dots cut through it, extruded into a beveled solid. */
function bubbleSolid(): THREE.ExtrudeGeometry {
  const w = 0.2;
  const h = 0.13;
  const r = 0.09;
  const shape = new THREE.Shape();
  shape.moveTo(-w + r, -h);
  shape.lineTo(-0.1, -h);
  shape.lineTo(-0.13, -h - 0.09);
  shape.lineTo(-0.01, -h);
  shape.lineTo(w - r, -h);
  shape.quadraticCurveTo(w, -h, w, -h + r);
  shape.lineTo(w, h - r);
  shape.quadraticCurveTo(w, h, w - r, h);
  shape.lineTo(-w + r, h);
  shape.quadraticCurveTo(-w, h, -w, h - r);
  shape.lineTo(-w, -h + r);
  shape.quadraticCurveTo(-w, -h, -w + r, -h);
  for (const cx of [-0.09, 0, 0.09]) {
    shape.holes.push(new THREE.Path().absarc(cx, 0, 0.026, 0, Math.PI * 2, true));
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geometry.translate(0, 0, -0.0225);
  return geometry;
}

const Y = new THREE.Vector3(0, 1, 0);

/**
 * AI-enabled CRM as a solid object: a glowing hub inside a glass shell, ticket cards (beveled slabs with raised title
 * bar, text lines and status dot) on one metal ring, chat bubbles (extruded, glossy) on another, with spokes tying
 * tickets to the hub. A point light in the hub makes the parts catch its colour. Click it to inspect: drag turns the whole model.
 */
export function CrmSolidModel({
  palette,
  stop,
  title,
  subtitle,
}: ModelProps & { title?: string; subtitle?: string }) {
  const bubbleCount = 12;
  const root = useRef<THREE.Group>(null);
  const pivot = useRef<THREE.Group>(null);
  const core = useRef<THREE.Mesh>(null);
  const shell = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Sprite>(null);
  const light = useRef<THREE.PointLight>(null);
  const tickets = useRef<(THREE.Group | null)[]>([]);
  const spokes = useRef<(THREE.Mesh | null)[]>([]);
  const bubbles = useRef<THREE.InstancedMesh>(null);
  const hover = useRef(0);
  const time = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const direction = useMemo(() => new THREE.Vector3(), []);
  const parts = useMemo(
    () => ({
      card: new RoundedBoxGeometry(CARD[0], CARD[1], CARD[2], 4, 0.035),
      bar: new RoundedBoxGeometry(0.26, 0.04, 0.02, 2, 0.01),
      line: new RoundedBoxGeometry(1, 0.028, 0.016, 2, 0.008),
      dot: new THREE.CylinderGeometry(0.035, 0.035, 0.02, 20),
      bubble: bubbleSolid(),
      ring: (radius: number) => new THREE.TorusGeometry(radius, 0.011, 12, 160),
      spoke: new THREE.CylinderGeometry(0.006, 0.006, 1, 6),
      sphere: new THREE.SphereGeometry(1, 48, 32),
      hit: new THREE.SphereGeometry(2.5, 12, 8),
    }),
    [],
  );
  const rings = useMemo(
    () => ({ ticket: parts.ring(TICKET_ORBIT), bubble: parts.ring(BUBBLE_ORBIT) }),
    [parts],
  );
  const hit = useMemo(() => new THREE.MeshBasicMaterial({ visible: false }), []);
  const colors = useMemo(() => {
    const accent = new THREE.Color(palette.accent);
    const ink = new THREE.Color(palette.ink);
    return {
      accent,
      ink,
      body: accent.clone().lerp(new THREE.Color("#05070d"), 0.82),
      metal: ink.clone().lerp(accent, 0.25),
    };
  }, [palette]);

  usePickable(root, () =>
    root.current && pivot.current
      ? {
          id: ID,
          title: title ?? "AI-enabled CRM",
          subtitle,
          pivot: pivot.current,
          frame: root.current,
        }
      : null,
  );
  useEffect(
    () => () => {
      Object.values(parts).forEach((entry) => {
        if (entry instanceof THREE.BufferGeometry) entry.dispose();
      });
      rings.ticket.dispose();
      rings.bubble.dispose();
      hit.dispose();
    },
    [parts, rings, hit],
  );
  useEffect(() => {
    const mesh = bubbles.current;
    if (!mesh) return;
    for (let i = 0; i < bubbleCount; i += 1) {
      mesh.setColorAt(i, i % 2 ? colors.ink : colors.accent);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [colors]);

  useFrame((_, delta) => {
    const state = stop.current;
    if (!state?.shown) return;
    const dt = Math.min(delta, 0.05);
    const near = state.near;
    time.current += dt * (1 + near * 0.8);
    const t = time.current;
    const pulse = Math.sin(t * 2.2);
    hover.current += ((inspect.hoverId === ID ? 1 : 0) - hover.current) * (1 - Math.exp(-9 * dt));
    const lift = hover.current;

    if (core.current) {
      core.current.rotation.set(t * 0.23, t * 0.4, 0);
      core.current.scale.setScalar(0.34 * (1 + 0.05 * pulse + 0.12 * near + 0.1 * lift));
      (core.current.material as THREE.MeshPhysicalMaterial).emissiveIntensity =
        1.1 + 0.5 * pulse + 0.9 * lift;
    }
    if (shell.current) shell.current.rotation.set(-t * 0.17, -t * 0.3, t * 0.1);
    halo.current?.scale.setScalar(2.3 + 0.7 * near + 0.2 * pulse + 0.4 * lift);
    if (light.current) light.current.intensity = 5 + 1.5 * pulse + 4 * near + 3 * lift;

    const radius = TICKET_ORBIT + 0.16 * near;
    tickets.current.forEach((ticket, i) => {
      if (!ticket) return;
      const angle = t * 0.28 + (i / TICKETS) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(t * 0.9 + i * 1.7) * 0.1;
      const z = Math.sin(angle) * radius;
      ticket.position.set(x, y, z);
      // Faces outward, a little tilted.
      ticket.rotation.set(TILT, -angle + Math.PI / 2, 0, "YXZ");
      const spoke = spokes.current[i];
      if (spoke) {
        const length = Math.hypot(x, y, z) * 0.44;
        spoke.position.set(x * 0.54, y * 0.54, z * 0.54);
        spoke.quaternion.setFromUnitVectors(Y, direction.set(x, y, z).normalize());
        spoke.scale.set(1, length, 1);
        (spoke.material as THREE.MeshStandardMaterial).emissiveIntensity =
          0.6 + 0.5 * pulse + 0.8 * near;
      }
    });

    const mesh = bubbles.current;
    if (!mesh) return;
    for (let i = 0; i < bubbleCount; i += 1) {
      const angle = -t * 0.2 + (i / bubbleCount) * Math.PI * 2 + seeded(i, 1) * 0.3;
      const orbit = BUBBLE_ORBIT + (seeded(i, 2) - 0.5) * 0.3 + 0.12 * near;
      const size = (0.8 + seeded(i, 3) * 0.5) * (0.88 + 0.12 * Math.sin(t * 1.5 + i * 2.1));
      dummy.position.set(
        Math.cos(angle) * orbit,
        Math.sin(t * 0.7 + i) * 0.14,
        Math.sin(angle) * orbit,
      );
      // Turned to look outward, so each bubble's face points away from the hub.
      dummy.rotation.set(-0.35, -angle + Math.PI / 2, 0, "YXZ");
      dummy.scale.set(size, size, size);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={root}>
      <mesh geometry={parts.hit} material={hit} userData={{ proxy: true }} />
      <group ref={pivot}>
        <sprite ref={halo} scale={2.3}>
          <spriteMaterial
            map={glowTexture()}
            color={palette.accent}
            transparent
            opacity={0.5}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <pointLight ref={light} color={palette.accent} intensity={5} distance={7} decay={2} />

        <mesh ref={core} geometry={parts.sphere} scale={0.34}>
          <meshPhysicalMaterial
            color={colors.accent}
            emissive={colors.accent}
            emissiveIntensity={1.1}
            roughness={0.18}
            metalness={0.1}
            clearcoat={1}
            clearcoatRoughness={0.08}
          />
        </mesh>
        <mesh ref={shell} geometry={parts.sphere} scale={0.6}>
          <meshPhysicalMaterial
            color={colors.ink}
            transparent
            opacity={0.12}
            roughness={0.04}
            metalness={0}
            clearcoat={1}
            clearcoatRoughness={0.03}
            depthWrite={false}
          />
        </mesh>

        <group rotation={[-TILT, 0, 0]}>
          <mesh geometry={rings.ticket} rotation={[Math.PI / 2, 0, 0]}>
            <meshStandardMaterial color={colors.metal} metalness={0.9} roughness={0.25} />
          </mesh>
          {Array.from({ length: TICKETS }, (_, i) => (
            <mesh
              key={`spoke-${i}`}
              ref={(mesh) => {
                spokes.current[i] = mesh;
              }}
              geometry={parts.spoke}
            >
              <meshStandardMaterial
                color={colors.accent}
                emissive={colors.accent}
                emissiveIntensity={0.8}
                roughness={0.4}
              />
            </mesh>
          ))}
          {Array.from({ length: TICKETS }, (_, i) => (
            <group
              key={`ticket-${i}`}
              ref={(group) => {
                tickets.current[i] = group;
              }}
            >
              <mesh geometry={parts.card}>
                <meshPhysicalMaterial
                  color={colors.body}
                  metalness={0.55}
                  roughness={0.32}
                  clearcoat={0.8}
                  clearcoatRoughness={0.2}
                />
              </mesh>
              <mesh geometry={parts.bar} position={[-0.14, 0.14, 0.02]}>
                <meshStandardMaterial
                  color={colors.accent}
                  emissive={colors.accent}
                  emissiveIntensity={0.9}
                />
              </mesh>
              {[0, 1, 2].map((row) => (
                <mesh
                  key={row}
                  geometry={parts.line}
                  position={[-0.31 + (0.34 - row * 0.06) / 2 + 0.05, 0.05 - row * 0.065, 0.018]}
                  scale={[0.34 - row * 0.06, 1, 1]}
                >
                  <meshStandardMaterial color={colors.ink} roughness={0.5} metalness={0.2} />
                </mesh>
              ))}
              <mesh
                geometry={parts.dot}
                position={[CARD[0] / 2 - 0.08, CARD[1] / 2 - 0.085, 0.02]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <meshStandardMaterial
                  color={i % 3 === 0 ? colors.ink : colors.accent}
                  emissive={i % 3 === 0 ? colors.ink : colors.accent}
                  emissiveIntensity={0.7}
                />
              </mesh>
            </group>
          ))}
        </group>

        <group rotation={[0.5, 0, 0.18]}>
          <mesh geometry={rings.bubble} rotation={[Math.PI / 2, 0, 0]}>
            <meshStandardMaterial color={colors.accent} metalness={0.8} roughness={0.3} />
          </mesh>
          <instancedMesh
            ref={bubbles}
            args={[parts.bubble, undefined, bubbleCount]}
            frustumCulled={false}
          >
            <meshPhysicalMaterial
              metalness={0.35}
              roughness={0.22}
              clearcoat={1}
              clearcoatRoughness={0.1}
            />
          </instancedMesh>
        </group>
      </group>
    </group>
  );
}
