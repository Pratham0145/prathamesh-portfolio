import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Lit } from "./Lit";
import type { ModelProps } from "./types";
import { glowTexture, smooth } from "./parts";

const AGENTS = 5;
const ORBIT = 1.9;
const PIECE = 0.27;
const CYCLE = 11;
/** Shares of the cycle: pieces fly in until BUILT, the block stays whole until RELEASE, then dissolves. */
const BUILT = 0.6;
const RELEASE = 0.88;
const FLIGHT = 0.16;

/** Universal Product Creation: agent nodes, linked by edges, hand pieces to the middle where they assemble into one finished block. */
export function ProductModel({ palette, stop, lite }: ModelProps) {
  const side = lite ? 2 : 3;
  const count = side * side * side;
  const nodes = useRef<(THREE.Group | null)[]>([]);
  const pieces = useRef<THREE.InstancedMesh>(null);
  const notes = useRef<THREE.InstancedMesh>(null);
  const frame = useRef<THREE.LineSegments>(null);
  const frameMaterial = useRef<THREE.LineBasicMaterial>(null);
  const glow = useRef<THREE.Sprite>(null);
  const time = useRef(0);
  const tools = useMemo(
    () => ({
      dummy: new THREE.Object3D(),
      turn: new THREE.Quaternion(),
      euler: new THREE.Euler(),
      slot: new THREE.Vector3(),
      color: new THREE.Color(),
      ink: new THREE.Color(palette.ink),
      accent: new THREE.Color(palette.accent),
      agents: Array.from({ length: AGENTS }, () => new THREE.Vector3()),
    }),
    [palette],
  );
  const parts = useMemo(() => {
    const links = new THREE.BufferGeometry();
    links.setAttribute("position", new THREE.BufferAttribute(new Float32Array(AGENTS * 12), 3));
    const box = new THREE.BoxGeometry(1, 1, 1);
    return {
      links,
      piece: new THREE.BoxGeometry(PIECE * 0.9, PIECE * 0.9, PIECE * 0.9),
      note: new THREE.SphereGeometry(0.04, 8, 8),
      frame: new THREE.EdgesGeometry(box),
      box,
    };
  }, []);
  // Slots of the finished block, bottom layer first, so it is built from the ground up.
  const slots = useMemo(() => {
    const list: THREE.Vector3[] = [];
    const half = (side - 1) / 2;
    for (let y = 0; y < side; y += 1)
      for (let z = 0; z < side; z += 1)
        for (let x = 0; x < side; x += 1)
          list.push(new THREE.Vector3((x - half) * PIECE, (y - half) * PIECE, (z - half) * PIECE));
    return list;
  }, [side]);
  useEffect(() => () => Object.values(parts).forEach((geometry) => geometry.dispose()), [parts]);

  useFrame((_, delta) => {
    const state = stop.current;
    if (!state?.shown) return;
    const near = state.near;
    time.current += Math.min(delta, 0.05) * (1 + near * 0.6);
    const t = time.current;
    const { dummy, turn, euler, slot, color, ink, accent, agents } = tools;

    // Agents sit on a slowly turning ring that faces the camera.
    const links = parts.links.getAttribute("position") as THREE.BufferAttribute;
    agents.forEach((agent, i) => {
      const angle = Math.PI / 2 + (i / AGENTS) * Math.PI * 2 + t * 0.08;
      agent.set(Math.cos(angle) * ORBIT, Math.sin(angle) * ORBIT * 0.86, Math.sin(i * 2.1) * 0.45);
    });
    agents.forEach((agent, i) => {
      const next = agents[(i + 1) % AGENTS] ?? agent;
      links.setXYZ(i * 4, agent.x, agent.y, agent.z);
      links.setXYZ(i * 4 + 1, next.x, next.y, next.z);
      links.setXYZ(i * 4 + 2, agent.x * 0.9, agent.y * 0.9, agent.z * 0.9);
      links.setXYZ(i * 4 + 3, agent.x * 0.36, agent.y * 0.36, agent.z * 0.36);
      const node = nodes.current[i];
      if (!node) return;
      node.position.copy(agent);
      node.scale.setScalar(1 + 0.12 * Math.sin(t * 1.6 + i * 1.3) + 0.2 * near);
      node.children[1]?.rotation.set(t * 0.6 + i, t * 0.4, 0);
    });
    links.needsUpdate = true;

    const phase = (t % CYCLE) / CYCLE;
    const leaving = smooth((phase - RELEASE) / (1 - RELEASE));
    const whole = smooth((phase - BUILT + 0.04) / 0.06) * (1 - leaving);
    euler.set(0.45, t * 0.3, 0.2);
    turn.setFromEuler(euler);
    const grow = 1 + 0.12 * near + 0.05 * whole;

    const mesh = pieces.current;
    if (mesh) {
      for (let i = 0; i < count; i += 1) {
        const from = agents[i % AGENTS];
        const home = slots[i];
        if (!from || !home) continue;
        const start = (i / count) * (BUILT - FLIGHT);
        const u = smooth((phase - start) / FLIGHT);
        slot
          .copy(home)
          .multiplyScalar(grow * (1 + leaving * 0.9))
          .applyQuaternion(turn);
        dummy.position.lerpVectors(from, slot, u);
        dummy.position.z += Math.sin(u * Math.PI) * 0.5;
        dummy.quaternion.copy(turn);
        dummy.scale.setScalar(Math.min(1, u * 8) * grow * (1 - leaving));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, color.copy(ink).lerp(accent, 0.25 + 0.75 * u));
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    if (frame.current) {
      frame.current.quaternion.copy(turn);
      frame.current.scale.setScalar(side * PIECE * grow * (1.08 + leaving * 0.9));
    }
    if (frameMaterial.current) frameMaterial.current.opacity = whole * 0.9;
    glow.current?.scale.setScalar(1.2 + 1.6 * whole + 0.4 * near);

    // Messages pass between neighbouring agents.
    const dots = notes.current;
    if (!dots) return;
    for (let i = 0; i < AGENTS; i += 1) {
      const from = agents[i];
      const to = agents[(i + 1) % AGENTS];
      if (!from || !to) continue;
      const along = (t * 0.35 + i * 0.37) % 1;
      dummy.position.lerpVectors(from, to, along);
      dummy.quaternion.identity();
      dummy.scale.setScalar(Math.sin(along * Math.PI) * 1.4);
      dummy.updateMatrix();
      dots.setMatrixAt(i, dummy.matrix);
    }
    dots.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <sprite ref={glow} scale={1.2}>
        <spriteMaterial
          map={glowTexture()}
          color={palette.accent}
          transparent
          opacity={0.4}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <lineSegments geometry={parts.links} frustumCulled={false}>
        <lineBasicMaterial color={palette.ink} transparent opacity={0.45} />
      </lineSegments>
      {Array.from({ length: AGENTS }, (_, i) => (
        <group
          key={i}
          ref={(group) => {
            nodes.current[i] = group;
          }}
        >
          <mesh>
            <sphereGeometry args={[0.13, 16, 16]} />
            <Lit color={palette.accent} />
          </mesh>
          <mesh>
            <torusGeometry args={[0.24, 0.008, 6, 40]} />
            <meshBasicMaterial color={palette.ink} transparent opacity={0.7} />
          </mesh>
          <mesh>
            <octahedronGeometry args={[0.2, 0]} />
            <meshBasicMaterial color={palette.ink} wireframe transparent opacity={0.3} />
          </mesh>
        </group>
      ))}
      <instancedMesh ref={pieces} args={[parts.piece, undefined, count]} frustumCulled={false}>
        <meshStandardMaterial metalness={0.35} roughness={0.3} envMapIntensity={1.3} />
      </instancedMesh>
      <lineSegments ref={frame} geometry={parts.frame}>
        <lineBasicMaterial ref={frameMaterial} color={palette.ink} transparent opacity={0} />
      </lineSegments>
      <instancedMesh ref={notes} args={[parts.note, undefined, AGENTS]} frustumCulled={false}>
        <meshBasicMaterial color={palette.accent} />
      </instancedMesh>
    </group>
  );
}
