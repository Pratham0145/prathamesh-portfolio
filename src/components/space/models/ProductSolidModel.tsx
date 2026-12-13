import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { ModelProps } from "./types";
import { glowTexture, smooth } from "./parts";
import { stretch, useDisposeGeometries, useSolidShell } from "./solidKit";

const AGENTS = 5;
const ORBIT = 1.9;
const PIECE = 0.27;
const SIDE = 3;
const COUNT = SIDE * SIDE * SIDE;
const CYCLE = 11;
/** Shares of the cycle: pieces fly in until BUILT, the block stays whole until RELEASE, then dissolves. */
const BUILT = 0.6;
const RELEASE = 0.88;
const FLIGHT = 0.16;

/**
 * Universal Product Creation as a solid object: five glossy agent nodes (a core, a ring and a glass crystal each) joined
 * by metal links hand beveled cubes to the middle, where they build up into one finished glass-cased block.
 */
export function ProductSolidModel({ palette, stop, title, subtitle }: ModelProps) {
  const { root, pivot, hit, lift } = useSolidShell({
    id: "project:graph",
    title,
    subtitle,
    fallback: "Universal Product Creation",
    radius: 2.5,
  });
  const nodes = useRef<(THREE.Group | null)[]>([]);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const crystals = useRef<(THREE.Mesh | null)[]>([]);
  const pieces = useRef<THREE.InstancedMesh>(null);
  const links = useRef<THREE.InstancedMesh>(null);
  const notes = useRef<THREE.InstancedMesh>(null);
  const shell = useRef<THREE.Mesh>(null);
  const shellMaterial = useRef<THREE.MeshPhysicalMaterial>(null);
  const glow = useRef<THREE.Sprite>(null);
  const light = useRef<THREE.PointLight>(null);
  const core = useRef<THREE.MeshStandardMaterial>(null);
  const time = useRef(0);
  const tools = useMemo(
    () => ({
      dummy: new THREE.Object3D(),
      turn: new THREE.Quaternion(),
      euler: new THREE.Euler(),
      slot: new THREE.Vector3(),
      from: new THREE.Vector3(),
      to: new THREE.Vector3(),
      color: new THREE.Color(),
      ink: new THREE.Color(palette.ink),
      accent: new THREE.Color(palette.accent),
      agents: Array.from({ length: AGENTS }, () => new THREE.Vector3()),
    }),
    [palette],
  );
  const parts = useMemo(
    () => ({
      core: new THREE.SphereGeometry(0.13, 32, 24),
      ring: new THREE.TorusGeometry(0.24, 0.014, 10, 48),
      crystal: new THREE.OctahedronGeometry(0.2, 0),
      link: new THREE.CylinderGeometry(0.01, 0.01, 1, 8),
      piece: new RoundedBoxGeometry(PIECE * 0.9, PIECE * 0.9, PIECE * 0.9, 3, 0.03),
      note: new THREE.SphereGeometry(0.045, 14, 10),
      shell: new RoundedBoxGeometry(1, 1, 1, 4, 0.06),
    }),
    [],
  );
  useDisposeGeometries(parts);
  // Slots of the finished block, bottom layer first, so it is built from the ground up.
  const slots = useMemo(() => {
    const list: THREE.Vector3[] = [];
    const half = (SIDE - 1) / 2;
    for (let y = 0; y < SIDE; y += 1)
      for (let z = 0; z < SIDE; z += 1)
        for (let x = 0; x < SIDE; x += 1)
          list.push(new THREE.Vector3((x - half) * PIECE, (y - half) * PIECE, (z - half) * PIECE));
    return list;
  }, []);
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const mesh = links.current;
    if (!mesh) return;
    for (let i = 0; i < AGENTS * 2; i += 1) {
      dummy.scale.setScalar(0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
  }, []);

  useFrame((_, delta) => {
    const state = stop.current;
    if (!state?.shown) return;
    const dt = Math.min(delta, 0.05);
    const near = state.near;
    const lit = lift(dt);
    time.current += dt * (1 + near * 0.6);
    const t = time.current;
    const { dummy, turn, euler, slot, from: a, to: b, color, ink, accent, agents } = tools;

    // Agents sit on a slowly turning ring.
    agents.forEach((agent, i) => {
      const angle = Math.PI / 2 + (i / AGENTS) * Math.PI * 2 + t * 0.08;
      agent.set(Math.cos(angle) * ORBIT, Math.sin(angle) * ORBIT * 0.86, Math.sin(i * 2.1) * 0.45);
      const node = nodes.current[i];
      if (node) {
        node.position.copy(agent);
        node.scale.setScalar(1 + 0.12 * Math.sin(t * 1.6 + i * 1.3) + 0.2 * near + 0.12 * lit);
      }
      rings.current[i]?.rotation.set(t * 0.6 + i, t * 0.4, 0);
      crystals.current[i]?.rotation.set(t * 0.3, t * 0.5 + i, 0);
    });
    // Links: each agent to the next, and each agent toward the middle.
    const linkMesh = links.current;
    if (linkMesh) {
      agents.forEach((agent, i) => {
        stretch(dummy, agent, agents[(i + 1) % AGENTS] ?? agent, 1);
        dummy.updateMatrix();
        linkMesh.setMatrixAt(i * 2, dummy.matrix);
        stretch(dummy, a.copy(agent).multiplyScalar(0.9), b.copy(agent).multiplyScalar(0.36), 0.8);
        dummy.updateMatrix();
        linkMesh.setMatrixAt(i * 2 + 1, dummy.matrix);
      });
      linkMesh.instanceMatrix.needsUpdate = true;
    }

    const phase = (t % CYCLE) / CYCLE;
    const leaving = smooth((phase - RELEASE) / (1 - RELEASE));
    const whole = smooth((phase - BUILT + 0.04) / 0.06) * (1 - leaving);
    euler.set(0.45, t * 0.3, 0.2);
    turn.setFromEuler(euler);
    const grow = 1 + 0.12 * near + 0.05 * whole;

    const mesh = pieces.current;
    if (mesh) {
      for (let i = 0; i < COUNT; i += 1) {
        const origin = agents[i % AGENTS];
        const home = slots[i];
        if (!origin || !home) continue;
        const start = (i / COUNT) * (BUILT - FLIGHT);
        const u = smooth((phase - start) / FLIGHT);
        slot
          .copy(home)
          .multiplyScalar(grow * (1 + leaving * 0.9))
          .applyQuaternion(turn);
        dummy.position.lerpVectors(origin, slot, u);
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
    // The finished block's glass case fades in as the last piece lands.
    if (shell.current) {
      shell.current.quaternion.copy(turn);
      shell.current.scale.setScalar(SIDE * PIECE * grow * (1.12 + leaving * 0.9));
    }
    if (shellMaterial.current) {
      shellMaterial.current.opacity = whole * 0.3;
      shellMaterial.current.emissiveIntensity = whole * 0.5;
    }
    if (core.current) core.current.emissiveIntensity = 0.9 + 0.6 * lit + 0.5 * whole;
    glow.current?.scale.setScalar(1.2 + 1.6 * whole + 0.4 * near);
    if (light.current) light.current.intensity = 2 + 6 * whole + 2 * near + 2 * lit;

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
    <group ref={root}>
      <mesh geometry={hit.geometry} material={hit.material} userData={{ proxy: true }} />
      <group ref={pivot}>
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
        <pointLight ref={light} color={palette.accent} intensity={2} distance={6} decay={2} />
        <instancedMesh ref={links} args={[parts.link, undefined, AGENTS * 2]} frustumCulled={false}>
          <meshStandardMaterial
            color={palette.ink}
            emissive={palette.accent}
            emissiveIntensity={0.35}
            metalness={0.8}
            roughness={0.3}
          />
        </instancedMesh>
        {Array.from({ length: AGENTS }, (_, i) => (
          <group
            key={i}
            ref={(group) => {
              nodes.current[i] = group;
            }}
          >
            <mesh geometry={parts.core}>
              <meshStandardMaterial
                ref={i === 0 ? core : undefined}
                color={palette.accent}
                emissive={palette.accent}
                emissiveIntensity={0.9}
                metalness={0.3}
                roughness={0.2}
              />
            </mesh>
            <mesh
              geometry={parts.ring}
              ref={(mesh) => {
                rings.current[i] = mesh;
              }}
            >
              <meshStandardMaterial color={palette.ink} metalness={0.9} roughness={0.22} />
            </mesh>
            <mesh
              geometry={parts.crystal}
              ref={(mesh) => {
                crystals.current[i] = mesh;
              }}
            >
              <meshPhysicalMaterial
                color={palette.ink}
                transparent
                opacity={0.2}
                roughness={0.05}
                metalness={0}
                clearcoat={1}
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}
        <instancedMesh ref={pieces} args={[parts.piece, undefined, COUNT]} frustumCulled={false}>
          <meshPhysicalMaterial
            metalness={0.45}
            roughness={0.26}
            clearcoat={1}
            clearcoatRoughness={0.12}
          />
        </instancedMesh>
        <mesh ref={shell} geometry={parts.shell}>
          <meshPhysicalMaterial
            ref={shellMaterial}
            color={palette.ink}
            emissive={palette.accent}
            emissiveIntensity={0}
            transparent
            opacity={0}
            roughness={0.04}
            metalness={0}
            clearcoat={1}
            depthWrite={false}
          />
        </mesh>
        <instancedMesh ref={notes} args={[parts.note, undefined, AGENTS]} frustumCulled={false}>
          <meshStandardMaterial
            color={palette.accent}
            emissive={palette.accent}
            emissiveIntensity={1.6}
          />
        </instancedMesh>
      </group>
    </group>
  );
}
