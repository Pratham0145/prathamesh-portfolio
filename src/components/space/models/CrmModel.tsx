import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Lit } from "./Lit";
import type { ModelProps } from "./types";
import { bubbleGeometry, cardLines, glowTexture, ringLine, seeded } from "./parts";

const TICKETS = 6;
const TILT = 0.42;
const TICKET_ORBIT = 1.5;
const BUBBLE_ORBIT = 2.05;
const CARD: [number, number] = [0.62, 0.42];

/** AI-enabled CRM: a glowing hub with ticket cards on one orbit and chat bubbles on another. */
export function CrmModel({ palette, stop, lite }: ModelProps) {
  const bubbleCount = lite ? 6 : 12;
  const core = useRef<THREE.Group>(null);
  const shell = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.Sprite>(null);
  const tickets = useRef<(THREE.Group | null)[]>([]);
  const bubbles = useRef<THREE.InstancedMesh>(null);
  const spokeMaterial = useRef<THREE.LineBasicMaterial>(null);
  const time = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const parts = useMemo(() => {
    const spokes = new THREE.BufferGeometry();
    spokes.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TICKETS * 6), 3));
    return {
      card: cardLines(CARD[0], CARD[1], 3),
      fill: new THREE.PlaneGeometry(CARD[0], CARD[1]),
      bubble: bubbleGeometry(),
      ticketRing: ringLine(TICKET_ORBIT),
      bubbleRing: ringLine(BUBBLE_ORBIT),
      spokes,
    };
  }, []);
  useEffect(() => () => Object.values(parts).forEach((geometry) => geometry.dispose()), [parts]);
  useEffect(() => {
    const mesh = bubbles.current;
    if (!mesh) return;
    const ink = new THREE.Color(palette.ink);
    const accent = new THREE.Color(palette.accent);
    for (let i = 0; i < bubbleCount; i += 1) mesh.setColorAt(i, i % 2 ? ink : accent);
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [palette, bubbleCount]);

  useFrame((_, delta) => {
    const state = stop.current;
    if (!state?.shown) return;
    const near = state.near;
    time.current += Math.min(delta, 0.05) * (1 + near * 0.8);
    const t = time.current;
    const pulse = Math.sin(t * 2.2);
    if (core.current) {
      core.current.rotation.set(t * 0.23, t * 0.4, 0);
      core.current.scale.setScalar(1 + 0.05 * pulse + 0.12 * near);
    }
    if (shell.current) shell.current.rotation.set(-t * 0.17, -t * 0.3, t * 0.1);
    glow.current?.scale.setScalar(2.3 + 0.7 * near + 0.2 * pulse);

    // Tickets circle the hub; a spoke ties each one to it.
    const radius = TICKET_ORBIT + 0.16 * near;
    const spokes = parts.spokes.getAttribute("position") as THREE.BufferAttribute;
    tickets.current.forEach((ticket, i) => {
      if (!ticket) return;
      const angle = t * 0.28 + (i / TICKETS) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(t * 0.9 + i * 1.7) * 0.1;
      const z = Math.sin(angle) * radius;
      ticket.position.set(x, y, z);
      ticket.rotation.set(TILT, Math.cos(angle) * 0.3, 0);
      spokes.setXYZ(i * 2, x * 0.3, y * 0.3, z * 0.3);
      spokes.setXYZ(i * 2 + 1, x * 0.78, y * 0.78, z * 0.78);
    });
    spokes.needsUpdate = true;
    if (spokeMaterial.current) spokeMaterial.current.opacity = 0.3 + 0.2 * pulse + 0.3 * near;

    // Chat bubbles drift the other way on the outer orbit, popping gently.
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
      dummy.rotation.set(-0.5, 0, 0);
      dummy.scale.set(i % 2 ? -size : size, size, size);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <sprite ref={glow} scale={2.3}>
        <spriteMaterial
          map={glowTexture()}
          color={palette.accent}
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <group ref={core}>
        <mesh>
          <icosahedronGeometry args={[0.34, 1]} />
          <Lit color={palette.accent} />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[0.36, 1]} />
          <meshBasicMaterial color={palette.ink} wireframe transparent opacity={0.5} />
        </mesh>
      </group>
      <mesh ref={shell}>
        <icosahedronGeometry args={[0.62, 1]} />
        <meshBasicMaterial color={palette.accent} wireframe transparent opacity={0.28} />
      </mesh>
      <group rotation={[-TILT, 0, 0]}>
        <lineLoop geometry={parts.ticketRing}>
          <lineBasicMaterial color={palette.ink} transparent opacity={0.22} />
        </lineLoop>
        <lineSegments geometry={parts.spokes} frustumCulled={false}>
          <lineBasicMaterial ref={spokeMaterial} color={palette.accent} transparent opacity={0.4} />
        </lineSegments>
        {Array.from({ length: TICKETS }, (_, i) => (
          <group
            key={i}
            ref={(group) => {
              tickets.current[i] = group;
            }}
          >
            <mesh geometry={parts.fill}>
              <meshBasicMaterial
                color={palette.ink}
                transparent
                opacity={0.1}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            <lineSegments geometry={parts.card}>
              <lineBasicMaterial color={palette.ink} transparent opacity={0.85} />
            </lineSegments>
            <mesh position={[CARD[0] / 2 - 0.08, CARD[1] / 2 - 0.085, 0.002]}>
              <circleGeometry args={[0.035, 14]} />
              <meshBasicMaterial color={i % 3 === 0 ? palette.ink : palette.accent} />
            </mesh>
          </group>
        ))}
      </group>
      <group rotation={[0.5, 0, 0.18]}>
        <lineLoop geometry={parts.bubbleRing}>
          <lineBasicMaterial color={palette.accent} transparent opacity={0.16} />
        </lineLoop>
        <instancedMesh
          ref={bubbles}
          args={[parts.bubble, undefined, bubbleCount]}
          frustumCulled={false}
        >
          <meshBasicMaterial
            transparent
            opacity={0.85}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </instancedMesh>
      </group>
    </group>
  );
}
