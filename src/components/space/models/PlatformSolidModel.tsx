import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { ModelProps } from "./types";
import { seeded } from "./parts";
import { pointAlong, polylineTube, stretch, useDisposeGeometries, useSolidShell } from "./solidKit";

const UNITS = 5;
const LEDS = 4;
const UNIT: [number, number, number] = [0.9, 0.24, 0.62];
const RACK = new THREE.Vector3(0.75, 0, 0);
const RACK_TURN = -0.5;
/** The three services, top to bottom: the workflow runner, the tracing tool and the scraper. */
const NODES: [number, number, number][] = [
  [-1.6, 1, 0.2],
  [-1.95, -0.1, -0.15],
  [-1.4, -1.1, 0.3],
];
const CHAIN: [number, number][] = [
  [-0.2, 0],
  [0, 0],
  [0.19, 0.11],
  [0.19, -0.11],
];

/**
 * The self-hosted LLM platform as a solid object: a rack of beveled metal servers with blinking lights, and three
 * services (a workflow chain, a tracing chart and a scraper flame) on turning rings, wired to the rack and to each
 * other by cables that carry glowing packets.
 */
export function PlatformSolidModel({ palette, stop, title, subtitle }: ModelProps) {
  const { root, pivot, hit, lift } = useSolidShell({
    id: "project:platform",
    title,
    subtitle,
    fallback: "Self-hosted LLM Platform",
    radius: 2.9,
  });
  const sway = useRef<THREE.Group>(null);
  const leds = useRef<THREE.InstancedMesh>(null);
  const packets = useRef<THREE.InstancedMesh>(null);
  const nodes = useRef<(THREE.Group | null)[]>([]);
  const halos = useRef<(THREE.Mesh | null)[]>([]);
  const flame = useRef<THREE.Mesh>(null);
  const flameMaterial = useRef<THREE.MeshStandardMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  const time = useRef(0);
  const tools = useMemo(
    () => ({
      dummy: new THREE.Object3D(),
      color: new THREE.Color(),
      ink: new THREE.Color(palette.ink),
      accent: new THREE.Color(palette.accent),
    }),
    [palette],
  );
  // Cables run from each service to its own server, with a right-angled bend; two more tie the services together.
  const wires = useMemo(() => {
    const list = NODES.map((node, i) => {
      const from = new THREE.Vector3(node[0] + 0.4, node[1], node[2]);
      const port = new THREE.Vector3(RACK.x - 0.52, (1 - i) * 0.56, 0.42);
      const bend = -0.55 + i * 0.16;
      return [
        from,
        new THREE.Vector3(bend, from.y, from.z),
        new THREE.Vector3(bend, port.y, port.z),
        port,
      ];
    });
    for (let i = 0; i < NODES.length - 1; i += 1) {
      const a = NODES[i];
      const b = NODES[i + 1];
      if (a && b) {
        list.push([
          new THREE.Vector3(a[0], a[1] - 0.4, a[2]),
          new THREE.Vector3(b[0], b[1] + 0.4, b[2]),
        ]);
      }
    }
    return list;
  }, []);
  const packetCount = wires.length * 2;
  const parts = useMemo(
    () => ({
      cables: wires.map((wire) => polylineTube(wire, 0.011)),
      unit: new RoundedBoxGeometry(UNIT[0], UNIT[1], UNIT[2], 3, 0.03),
      rail: new RoundedBoxGeometry(0.05, UNITS * 0.3 + 0.16, 0.05, 2, 0.015),
      cap: new RoundedBoxGeometry(UNIT[0] + 0.12, 0.05, UNIT[2] + 0.1, 2, 0.02),
      vent: new RoundedBoxGeometry(0.02, 0.1, 0.012, 2, 0.005),
      led: new RoundedBoxGeometry(0.035, 0.035, 0.012, 2, 0.008),
      packet: new THREE.SphereGeometry(0.05, 14, 10),
      halo: new THREE.TorusGeometry(0.4, 0.012, 8, 56),
      dot: new THREE.SphereGeometry(0.055, 20, 14),
      link: new THREE.CylinderGeometry(0.01, 0.01, 1, 8),
      bar: new RoundedBoxGeometry(1, 0.045, 0.03, 2, 0.012),
      flame: new THREE.ConeGeometry(0.17, 0.42, 24, 2),
      stub: new THREE.ConeGeometry(0.08, 0.2, 18),
    }),
    [wires],
  );
  useDisposeGeometries(parts);
  useEffect(() => () => parts.cables.forEach((cable) => cable.dispose()), [parts]);
  const ledSpots = useMemo(() => {
    const matrix = new THREE.Matrix4();
    return Array.from({ length: UNITS * LEDS }, (_, i) =>
      matrix
        .clone()
        .setPosition(
          -0.34 + (i % LEDS) * 0.08,
          (Math.floor(i / LEDS) - (UNITS - 1) / 2) * 0.3,
          UNIT[2] / 2 + 0.006,
        ),
    );
  }, []);
  useEffect(() => {
    const lights = leds.current;
    if (!lights) return;
    ledSpots.forEach((matrix, i) => lights.setMatrixAt(i, matrix));
    lights.instanceMatrix.needsUpdate = true;
  }, [ledSpots]);
  const chain = useMemo(() => {
    const dummy = new THREE.Object3D();
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const spoke = (x: number, y: number) => {
      stretch(dummy, a.set(0, 0, 0), b.set(x, y, 0), 1);
      return {
        position: dummy.position.toArray(),
        quaternion: dummy.quaternion.toArray(),
        scale: dummy.scale.toArray(),
      };
    };
    return [spoke(-0.2, 0), spoke(0.19, 0.11), spoke(0.19, -0.11)];
  }, []);

  useFrame((_, delta) => {
    const state = stop.current;
    if (!state?.shown) return;
    const dt = Math.min(delta, 0.05);
    const near = state.near;
    const glow = lift(dt);
    time.current += dt * (1 + near * 0.8);
    const t = time.current;
    const { dummy, color, ink, accent } = tools;
    if (sway.current)
      sway.current.rotation.set(Math.sin(t * 0.23) * 0.04, Math.sin(t * 0.3) * 0.1, 0);
    nodes.current.forEach((node, i) => {
      const home = NODES[i];
      if (!node || !home) return;
      node.position.set(home[0], home[1] + Math.sin(t * 0.8 + i * 2.2) * 0.06, home[2]);
      halos.current[i]?.rotation.set(Math.PI / 2, 0, t * 0.2 * (i % 2 ? -1 : 1));
    });
    if (flame.current) flame.current.scale.set(1, 1 + 0.2 * Math.sin(t * 7) + 0.1 * near, 1);
    if (flameMaterial.current)
      flameMaterial.current.emissiveIntensity = 1.2 + 0.5 * Math.sin(t * 9) + 1.2 * glow;
    if (light.current) light.current.intensity = 4 + 3 * near + 3 * glow;

    // Status lights blink at their own pace.
    const lights = leds.current;
    if (lights) {
      for (let i = 0; i < UNITS * LEDS; i += 1) {
        const on = Math.sin(t * (1.5 + seeded(i, 1) * 4) + seeded(i, 2) * 6) > 0.1 - near * 0.5;
        lights.setColorAt(
          i,
          color
            .copy(ink)
            .multiplyScalar(0.25)
            .lerp(accent, on ? 1 : 0),
        );
      }
      if (lights.instanceColor) lights.instanceColor.needsUpdate = true;
    }
    const dots = packets.current;
    if (!dots) return;
    for (let i = 0; i < packetCount; i += 1) {
      const wire = wires[i % wires.length];
      if (!wire) continue;
      const u = (t * 0.3 + seeded(i, 3) + Math.floor(i / wires.length) * 0.5) % 1;
      // Odd cables carry replies back the other way.
      pointAlong(wire, (i % wires.length) % 2 ? 1 - u : u, dummy.position);
      dummy.scale.setScalar(Math.sin(u * Math.PI));
      dummy.updateMatrix();
      dots.setMatrixAt(i, dummy.matrix);
    }
    dots.instanceMatrix.needsUpdate = true;
  });

  const metal = { color: palette.ink, metalness: 0.88, roughness: 0.26 } as const;
  const body = useMemo(
    () => new THREE.Color(palette.ink).lerp(new THREE.Color("#07090f"), 0.72),
    [palette],
  );

  return (
    <group ref={root}>
      <mesh geometry={hit.geometry} material={hit.material} userData={{ proxy: true }} />
      <group ref={pivot}>
        <pointLight
          ref={light}
          color={palette.accent}
          intensity={4}
          distance={7}
          decay={2}
          position={[0, 0.4, 1.2]}
        />
        <group ref={sway}>
          {parts.cables.map((cable, i) => (
            <mesh key={i} geometry={cable}>
              <meshStandardMaterial
                color={palette.ink}
                emissive={palette.accent}
                emissiveIntensity={0.25}
                metalness={0.6}
                roughness={0.4}
              />
            </mesh>
          ))}
          <instancedMesh
            ref={packets}
            args={[parts.packet, undefined, packetCount]}
            frustumCulled={false}
          >
            <meshStandardMaterial
              color={palette.accent}
              emissive={palette.accent}
              emissiveIntensity={2}
            />
          </instancedMesh>
          <group position={RACK} rotation={[0.1, RACK_TURN, 0]}>
            {[-1, 1].map((side) => (
              <mesh key={side} geometry={parts.rail} position={[side * (UNIT[0] / 2 + 0.03), 0, 0]}>
                <meshStandardMaterial {...metal} />
              </mesh>
            ))}
            {[-1, 1].map((end) => (
              <mesh
                key={end}
                geometry={parts.cap}
                position={[0, end * ((UNITS * 0.3 + 0.16) / 2), 0]}
              >
                <meshStandardMaterial
                  color={palette.accent}
                  emissive={palette.accent}
                  emissiveIntensity={0.35}
                  metalness={0.7}
                  roughness={0.3}
                />
              </mesh>
            ))}
            {Array.from({ length: UNITS }, (_, i) => (
              <group key={i} position={[0, (i - (UNITS - 1) / 2) * 0.3, 0]}>
                <mesh geometry={parts.unit}>
                  <meshPhysicalMaterial
                    color={body}
                    metalness={0.85}
                    roughness={0.28}
                    clearcoat={0.7}
                    clearcoatRoughness={0.2}
                  />
                </mesh>
                {[0, 1, 2, 3].map((v) => (
                  <mesh
                    key={v}
                    geometry={parts.vent}
                    position={[0.12 + v * 0.07, 0, UNIT[2] / 2 + 0.004]}
                  >
                    <meshStandardMaterial color={palette.ink} metalness={0.4} roughness={0.5} />
                  </mesh>
                ))}
              </group>
            ))}
            <instancedMesh ref={leds} args={[parts.led, undefined, UNITS * LEDS]}>
              <meshBasicMaterial toneMapped={false} />
            </instancedMesh>
          </group>
          {NODES.map((_, i) => (
            <group
              key={i}
              ref={(group) => {
                nodes.current[i] = group;
              }}
            >
              <mesh
                geometry={parts.halo}
                ref={(mesh) => {
                  halos.current[i] = mesh;
                }}
              >
                <meshStandardMaterial {...metal} />
              </mesh>
              {i === 0 && (
                <>
                  {chain.map((spoke, k) => (
                    <mesh
                      key={k}
                      geometry={parts.link}
                      position={spoke.position as [number, number, number]}
                      quaternion={spoke.quaternion as [number, number, number, number]}
                      scale={spoke.scale as [number, number, number]}
                    >
                      <meshStandardMaterial {...metal} />
                    </mesh>
                  ))}
                  {CHAIN.map(([x, y], dot) => (
                    <mesh key={dot} geometry={parts.dot} position={[x, y, 0]}>
                      <meshStandardMaterial
                        color={dot === 1 ? palette.ink : palette.accent}
                        emissive={dot === 1 ? palette.ink : palette.accent}
                        emissiveIntensity={0.7}
                        metalness={0.4}
                        roughness={0.25}
                      />
                    </mesh>
                  ))}
                </>
              )}
              {i === 1 &&
                [0.42, 0.28, 0.2, 0.12].map((length, bar) => (
                  <mesh
                    key={bar}
                    geometry={parts.bar}
                    position={[-0.21 + bar * 0.05 + length / 2, 0.14 - bar * 0.09, 0]}
                    scale={[length, 1, 1]}
                  >
                    <meshStandardMaterial
                      color={bar ? palette.accent : palette.ink}
                      emissive={bar ? palette.accent : palette.ink}
                      emissiveIntensity={0.6}
                      metalness={0.4}
                      roughness={0.3}
                    />
                  </mesh>
                ))}
              {i === 2 && (
                <>
                  <mesh ref={flame} geometry={parts.flame} position={[0, -0.02, 0]}>
                    <meshStandardMaterial
                      ref={flameMaterial}
                      color={palette.accent}
                      emissive={palette.accent}
                      emissiveIntensity={1.4}
                      transparent
                      opacity={0.85}
                      roughness={0.3}
                    />
                  </mesh>
                  <mesh geometry={parts.stub} position={[0, -0.1, 0]}>
                    <meshStandardMaterial color={palette.ink} metalness={0.7} roughness={0.3} />
                  </mesh>
                </>
              )}
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
