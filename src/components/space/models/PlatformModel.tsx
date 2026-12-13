import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Gloss, Lit } from "./Lit";
import type { ModelProps } from "./types";
import { ringLine, seeded } from "./parts";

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

/** Point at share `u` of a polyline. */
function along(points: THREE.Vector3[], u: number, out: THREE.Vector3): THREE.Vector3 {
  const lengths = points.slice(1).map((point, i) => point.distanceTo(points[i] ?? point));
  let left = u * lengths.reduce((sum, length) => sum + length, 0);
  for (let i = 0; i < lengths.length; i += 1) {
    const length = lengths[i] ?? 0;
    const a = points[i];
    const b = points[i + 1];
    if (!a || !b) break;
    if (left <= length || i === lengths.length - 1) {
      return out.lerpVectors(a, b, length ? Math.min(1, left / length) : 0);
    }
    left -= length;
  }
  return out;
}

/** Self-hosted LLM platform: a small rack of servers, with the workflow, tracing and scraping services wired to it and to each other. */
export function PlatformModel({ palette, stop, lite }: ModelProps) {
  const perWire = lite ? 1 : 2;
  const sway = useRef<THREE.Group>(null);
  const leds = useRef<THREE.InstancedMesh>(null);
  const packets = useRef<THREE.InstancedMesh>(null);
  const nodes = useRef<(THREE.Group | null)[]>([]);
  const flame = useRef<THREE.Mesh>(null);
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
  const packetCount = wires.length * perWire;
  const parts = useMemo(() => {
    const points: number[] = [];
    for (const wire of wires) {
      for (let i = 0; i < wire.length - 1; i += 1) {
        const a = wire[i];
        const b = wire[i + 1];
        if (a && b) points.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    const cables = new THREE.BufferGeometry();
    cables.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    const vents: number[] = [];
    for (let v = 0; v < 4; v += 1) {
      const x = 0.12 + v * 0.07;
      vents.push(x, -0.06, UNIT[2] / 2 + 0.002, x, 0.06, UNIT[2] / 2 + 0.002);
    }
    const vent = new THREE.BufferGeometry();
    vent.setAttribute("position", new THREE.Float32BufferAttribute(vents, 3));
    const unit = new THREE.BoxGeometry(...UNIT);
    const frame = new THREE.BoxGeometry(UNIT[0] + 0.12, UNITS * 0.3 + 0.16, UNIT[2] + 0.1);
    const chain = new THREE.BufferGeometry();
    chain.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [-0.2, 0, 0, 0, 0, 0, 0, 0, 0, 0.19, 0.11, 0, 0, 0, 0, 0.19, -0.11, 0],
        3,
      ),
    );
    return {
      cables,
      vent,
      unit,
      unitEdges: new THREE.EdgesGeometry(unit),
      frameEdges: new THREE.EdgesGeometry(frame),
      frame,
      led: new THREE.BoxGeometry(0.035, 0.035, 0.01),
      packet: new THREE.SphereGeometry(0.045, 8, 8),
      halo: ringLine(0.4, 6),
      chain,
    };
  }, [wires]);
  useEffect(() => () => Object.values(parts).forEach((geometry) => geometry.dispose()), [parts]);

  useFrame((_, delta) => {
    const state = stop.current;
    if (!state?.shown) return;
    const near = state.near;
    time.current += Math.min(delta, 0.05) * (1 + near * 0.8);
    const t = time.current;
    const { dummy, color, ink, accent } = tools;
    if (sway.current)
      sway.current.rotation.set(Math.sin(t * 0.23) * 0.04, Math.sin(t * 0.3) * 0.1, 0);
    nodes.current.forEach((node, i) => {
      const home = NODES[i];
      if (!node || !home) return;
      node.position.set(home[0], home[1] + Math.sin(t * 0.8 + i * 2.2) * 0.06, home[2]);
      node.children[0]?.rotation.set(Math.PI / 2, 0, t * 0.2 * (i % 2 ? -1 : 1));
    });
    if (flame.current) flame.current.scale.set(1, 1 + 0.2 * Math.sin(t * 7) + 0.1 * near, 1);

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
      along(wire, (i % wires.length) % 2 ? 1 - u : u, dummy.position);
      dummy.scale.setScalar(Math.sin(u * Math.PI));
      dummy.updateMatrix();
      dots.setMatrixAt(i, dummy.matrix);
    }
    dots.instanceMatrix.needsUpdate = true;
  });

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

  return (
    <group ref={sway}>
      <lineSegments geometry={parts.cables}>
        <lineBasicMaterial color={palette.ink} transparent opacity={0.5} />
      </lineSegments>
      <instancedMesh
        ref={packets}
        args={[parts.packet, undefined, packetCount]}
        frustumCulled={false}
      >
        <meshBasicMaterial color={palette.accent} />
      </instancedMesh>
      <group position={RACK} rotation={[0.1, RACK_TURN, 0]}>
        <lineSegments geometry={parts.frameEdges}>
          <lineBasicMaterial color={palette.accent} transparent opacity={0.8} />
        </lineSegments>
        {Array.from({ length: UNITS }, (_, i) => (
          <group key={i} position={[0, (i - (UNITS - 1) / 2) * 0.3, 0]}>
            <mesh geometry={parts.unit}>
              <Gloss color={palette.ink} />
            </mesh>
            <lineSegments geometry={parts.unitEdges}>
              <lineBasicMaterial color={palette.ink} transparent opacity={0.75} />
            </lineSegments>
            <lineSegments geometry={parts.vent}>
              <lineBasicMaterial color={palette.ink} transparent opacity={0.5} />
            </lineSegments>
          </group>
        ))}
        <instancedMesh ref={leds} args={[parts.led, undefined, UNITS * LEDS]}>
          <meshBasicMaterial />
        </instancedMesh>
      </group>
      {NODES.map((_, i) => (
        <group
          key={i}
          ref={(group) => {
            nodes.current[i] = group;
          }}
        >
          <lineLoop geometry={parts.halo}>
            <lineBasicMaterial color={palette.ink} transparent opacity={0.6} />
          </lineLoop>
          {i === 0 && (
            <>
              <lineSegments geometry={parts.chain}>
                <lineBasicMaterial color={palette.ink} />
              </lineSegments>
              {(
                [
                  [-0.2, 0],
                  [0, 0],
                  [0.19, 0.11],
                  [0.19, -0.11],
                ] as const
              ).map(([x, y], dot) => (
                <mesh key={dot} position={[x, y, 0]}>
                  <sphereGeometry args={[0.055, 12, 12]} />
                  <Lit color={dot === 1 ? palette.ink : palette.accent} />
                </mesh>
              ))}
            </>
          )}
          {i === 1 &&
            [0.42, 0.28, 0.2, 0.12].map((length, bar) => (
              <mesh key={bar} position={[-0.21 + bar * 0.05 + length / 2, 0.14 - bar * 0.09, 0]}>
                <boxGeometry args={[length, 0.045, 0.02]} />
                <Lit color={bar ? palette.accent : palette.ink} />
              </mesh>
            ))}
          {i === 2 && (
            <>
              <mesh ref={flame} position={[0, -0.02, 0]}>
                <coneGeometry args={[0.17, 0.42, 7, 2]} />
                <meshBasicMaterial color={palette.accent} wireframe />
              </mesh>
              <mesh position={[0, -0.1, 0]}>
                <coneGeometry args={[0.08, 0.2, 7]} />
                <Lit color={palette.ink} />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  );
}
