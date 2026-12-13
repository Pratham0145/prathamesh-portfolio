import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { ModelProps } from "./types";
import { glowTexture } from "./parts";
import { useDisposeGeometries, useSolidShell } from "./solidKit";

/** Where the CRM, tariff and usage streams start, and the point on the ledger where they meet. */
const SOURCES: [number, number, number][] = [
  [-1.5, 1.1, 0.2],
  [-1.7, -0.05, -0.3],
  [-1.4, -1.15, 0.3],
];
const HUB = new THREE.Vector3(0.3, -0.05, 0.05);
const PIVOT = new THREE.Vector3(1, 0.42, 0.2);
const ARM = 0.52;
const CYCLE = 5;
const TRAVEL = 0.45;
const PULSE = 0.4;
const PER_STREAM = 13;
/** Height of the ledger's text rows. */
const ROWS = [0.247, -0.076, -0.399, -0.722];
const SIZE = { wide: 1.6, narrow: 1.25 };

/** A thin cylinder (standing along Y) from `a` to `b` in the XY plane, as props for a mesh. */
function cord(a: [number, number], b: [number, number]) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return {
    position: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0] as [number, number, number],
    rotation: [0, 0, -Math.atan2(dx, dy)] as [number, number, number],
    length: Math.hypot(dx, dy),
  };
}

/**
 * Billing reconciliation as a solid object: three streams of glowing record chips run down glass tubes into a slab
 * ledger with raised rows and a balance beside it; every few seconds a flagged record rides in, the ledger's flagged
 * row lights in the alert colour, rings spread and the balance tips.
 */
export function LedgerSolidModel({ palette, stop, title, subtitle }: ModelProps) {
  const { root, pivot, hit, lift } = useSolidShell({
    id: "project:ledger",
    title,
    subtitle,
    fallback: "Telecom Billing Reconciliation",
    radius: 3.1,
  });
  const narrow = useThree((state) => state.size.width / Math.max(1, state.size.height) < 0.7);
  const count = PER_STREAM * SOURCES.length;
  const records = useRef<THREE.InstancedMesh>(null);
  const beam = useRef<THREE.Mesh>(null);
  const pans = useRef<(THREE.Group | null)[]>([]);
  const anomaly = useRef<THREE.Group>(null);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const ringMaterials = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const flag = useRef<THREE.MeshStandardMaterial>(null);
  const flagged = useRef<THREE.MeshStandardMaterial>(null);
  const flash = useRef<THREE.Sprite>(null);
  const flashMaterial = useRef<THREE.SpriteMaterial>(null);
  const glow = useRef<THREE.Sprite>(null);
  const ledger = useRef<THREE.MeshPhysicalMaterial>(null);
  const hubMaterial = useRef<THREE.MeshStandardMaterial>(null);
  const emblems = useRef<(THREE.Group | null)[]>([]);
  const time = useRef(0);
  const tools = useMemo(() => ({ dummy: new THREE.Object3D(), point: new THREE.Vector3() }), []);
  const curves = useMemo(
    () =>
      SOURCES.map((source, i) => {
        const from = new THREE.Vector3(...source);
        const bend = from
          .clone()
          .lerp(HUB, 0.55)
          .add(new THREE.Vector3(0, (1 - i) * 0.45, 0.45));
        return new THREE.QuadraticBezierCurve3(from, bend, HUB);
      }),
    [],
  );
  const parts = useMemo(
    () => ({
      tubes: curves.map((curve) => new THREE.TubeGeometry(curve, 28, 0.012, 6, false)),
      record: new RoundedBoxGeometry(0.13, 0.08, 0.03, 2, 0.012),
      slab: new RoundedBoxGeometry(1.5, 1.9, 0.07, 4, 0.04),
      row: new RoundedBoxGeometry(1, 0.1, 0.02, 2, 0.012),
      marker: new RoundedBoxGeometry(0.2, 0.2, 0.025, 2, 0.02),
      card: new RoundedBoxGeometry(0.42, 0.28, 0.03, 3, 0.02),
      line: new RoundedBoxGeometry(1, 0.03, 0.015, 2, 0.008),
      dial: new THREE.CylinderGeometry(0.17, 0.17, 0.04, 36),
      needle: new RoundedBoxGeometry(0.014, 0.15, 0.016, 2, 0.006),
      column: new RoundedBoxGeometry(0.06, 1, 0.06, 2, 0.012),
      hub: new THREE.OctahedronGeometry(0.13, 0),
      ring: new THREE.TorusGeometry(0.5, 0.03, 10, 64),
      ball: new THREE.SphereGeometry(0.12, 24, 16),
      pole: new THREE.CylinderGeometry(0.025, 0.03, 1.1, 14),
      base: new THREE.CylinderGeometry(0.2, 0.26, 0.06, 28),
      beam: new RoundedBoxGeometry(ARM * 2, 0.04, 0.04, 2, 0.015),
      pivot: new THREE.OctahedronGeometry(0.07, 0),
      pan: new THREE.CylinderGeometry(0.2, 0.18, 0.03, 32),
      thread: new THREE.CylinderGeometry(0.006, 0.006, 1, 6),
    }),
    [curves],
  );
  useDisposeGeometries(parts);
  useEffect(() => () => parts.tubes.forEach((tube) => tube.dispose()), [parts]);
  useEffect(() => {
    const mesh = records.current;
    if (!mesh) return;
    const ink = new THREE.Color(palette.ink);
    const accent = new THREE.Color(palette.accent);
    // Brighter than the theme colours, so the streams glow as strongly as the other models.
    const tints = [
      accent.clone().multiplyScalar(1.6),
      ink.clone().multiplyScalar(1.2),
      ink.clone().lerp(accent, 0.6).multiplyScalar(1.5),
    ];
    for (let i = 0; i < count; i += 1) mesh.setColorAt(i, tints[i % SOURCES.length] ?? ink);
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [palette, count]);
  const body = useMemo(
    () => new THREE.Color(palette.accent).lerp(new THREE.Color("#05070d"), 0.85),
    [palette],
  );

  useFrame((_, delta) => {
    const state = stop.current;
    if (!state?.shown) return;
    const dt = Math.min(delta, 0.05);
    const near = state.near;
    const lit = lift(dt);
    time.current += dt * (1 + near * 0.7);
    const t = time.current;
    const { dummy, point } = tools;

    // Records flow down their stream and shrink into the ledger.
    const mesh = records.current;
    if (mesh) {
      for (let i = 0; i < count; i += 1) {
        const curve = curves[i % SOURCES.length];
        if (!curve) continue;
        const u = (t * 0.2 + Math.floor(i / SOURCES.length) / PER_STREAM + (i % 3) * 0.11) % 1;
        curve.getPoint(u, dummy.position);
        dummy.rotation.set(0, 0, Math.sin(u * 6 + i) * 0.4);
        dummy.scale.setScalar(Math.min(1, u * 8) * (1 - u * u * 0.7));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    emblems.current.forEach((emblem, i) => {
      if (emblem) emblem.rotation.set(0, Math.sin(t * 0.6 + i * 2) * 0.5, 0);
    });

    // One flagged record per cycle: it rides a stream in, then the ledger pulses and the balance tips.
    const cycle = (t % CYCLE) / CYCLE;
    const stream = curves[Math.floor(t / CYCLE) % SOURCES.length];
    const pulse = cycle > TRAVEL && cycle < TRAVEL + PULSE ? (cycle - TRAVEL) / PULSE : -1;
    if (anomaly.current) {
      anomaly.current.visible = cycle <= TRAVEL && Boolean(stream);
      if (stream) anomaly.current.position.copy(stream.getPoint(cycle / TRAVEL, point));
      anomaly.current.scale.setScalar(1 + 0.3 * Math.sin(t * 9));
    }
    // Two alert rings spread from the ledger, one after the other, with a flash behind them.
    rings.current.forEach((ring, i) => {
      const p = pulse < 0 ? -1 : pulse * 1.3 - i * 0.3;
      const live = p >= 0 && p <= 1;
      if (ring) {
        ring.visible = live;
        ring.scale.setScalar(0.3 + 2.4 * Math.max(0, p));
      }
      const material = ringMaterials.current[i];
      if (material) material.opacity = live ? 1 - p : 0;
    });
    if (flash.current) {
      flash.current.visible = pulse >= 0;
      flash.current.scale.setScalar(1 + 3.5 * Math.max(0, pulse));
    }
    if (flashMaterial.current) flashMaterial.current.opacity = pulse >= 0 ? (1 - pulse) * 0.9 : 0;
    const blink = pulse >= 0 ? (1 - pulse * 0.6) * (0.65 + 0.35 * Math.sin(t * 14)) : 0;
    if (flag.current) flag.current.emissiveIntensity = blink * 2.4;
    if (flagged.current) flagged.current.emissiveIntensity = blink * 1.6;
    if (ledger.current) ledger.current.emissiveIntensity = 0.08 + 0.35 * lit + 0.3 * blink;
    if (hubMaterial.current) hubMaterial.current.emissiveIntensity = 0.9 + 0.8 * lit;
    const tip = Math.sin(t * 0.7) * 0.05 + (pulse >= 0 ? Math.sin(pulse * Math.PI) * 0.2 : 0);
    if (beam.current) beam.current.rotation.z = tip;
    pans.current.forEach((pan, i) => {
      const side = i ? 1 : -1;
      pan?.position.set(side * ARM * Math.cos(tip), side * ARM * Math.sin(tip), 0);
    });
    glow.current?.scale.setScalar(1.6 + 0.6 * near + 0.15 * Math.sin(t * 2));
  });

  const left = cord([0, 0], [-0.2, -0.36]);
  const right = cord([0, 0], [0.2, -0.36]);
  const steel = { color: palette.ink, metalness: 0.85, roughness: 0.28 } as const;

  return (
    <group ref={root}>
      <mesh geometry={hit.geometry} material={hit.material} userData={{ proxy: true }} />
      <group ref={pivot}>
        <group scale={narrow ? SIZE.narrow : SIZE.wide} position={[narrow ? 0 : -0.3, 0, 0]}>
          <pointLight
            color={palette.accent}
            intensity={5}
            distance={6}
            decay={2}
            position={[0.4, 0, 1]}
          />
          {parts.tubes.map((tube, i) => (
            <mesh key={i} geometry={tube}>
              <meshStandardMaterial
                color={palette.accent}
                emissive={palette.accent}
                emissiveIntensity={0.9}
                roughness={0.3}
              />
            </mesh>
          ))}
          <instancedMesh
            ref={records}
            args={[parts.record, undefined, count]}
            frustumCulled={false}
          >
            <meshBasicMaterial toneMapped={false} />
          </instancedMesh>
          {SOURCES.map((source, i) => (
            <group
              key={i}
              position={source}
              ref={(group) => {
                emblems.current[i] = group;
              }}
            >
              <sprite scale={0.9}>
                <spriteMaterial
                  map={glowTexture()}
                  color={palette.accent}
                  transparent
                  opacity={0.45}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </sprite>
              {i === 0 && (
                <>
                  <mesh geometry={parts.card}>
                    <meshPhysicalMaterial
                      color={body}
                      metalness={0.55}
                      roughness={0.32}
                      clearcoat={0.8}
                    />
                  </mesh>
                  <mesh geometry={parts.line} position={[-0.08, 0.07, 0.02]} scale={[0.14, 1, 1]}>
                    <meshStandardMaterial
                      color={palette.accent}
                      emissive={palette.accent}
                      emissiveIntensity={0.9}
                    />
                  </mesh>
                  <mesh geometry={parts.line} position={[-0.04, -0.01, 0.02]} scale={[0.22, 1, 1]}>
                    <meshStandardMaterial
                      color={palette.ink}
                      emissive={palette.ink}
                      emissiveIntensity={0.4}
                    />
                  </mesh>
                  <mesh geometry={parts.line} position={[-0.07, -0.07, 0.02]} scale={[0.16, 1, 1]}>
                    <meshStandardMaterial
                      color={palette.ink}
                      emissive={palette.ink}
                      emissiveIntensity={0.4}
                    />
                  </mesh>
                </>
              )}
              {i === 1 && (
                <>
                  <mesh geometry={parts.dial} rotation={[Math.PI / 2, 0, 0]}>
                    <meshPhysicalMaterial
                      color={palette.ink}
                      metalness={0.8}
                      roughness={0.25}
                      clearcoat={0.8}
                    />
                  </mesh>
                  <mesh
                    geometry={parts.needle}
                    position={[0.03, 0.04, 0.03]}
                    rotation={[0, 0, -0.6]}
                  >
                    <meshStandardMaterial
                      color={palette.accent}
                      emissive={palette.accent}
                      emissiveIntensity={1.1}
                    />
                  </mesh>
                </>
              )}
              {i === 2 &&
                [0.1, 0.2, 0.14, 0.26].map((height, b) => (
                  <mesh
                    key={b}
                    geometry={parts.column}
                    position={[-0.15 + b * 0.1, height / 2 - 0.13, 0]}
                    scale={[1, height, 1]}
                  >
                    <meshStandardMaterial
                      color={b % 2 ? palette.accent : palette.ink}
                      emissive={b % 2 ? palette.accent : palette.ink}
                      emissiveIntensity={0.7}
                      metalness={0.3}
                      roughness={0.35}
                    />
                  </mesh>
                ))}
            </group>
          ))}

          <group position={[1, 0, -0.3]}>
            <sprite scale={3.4} position={[0, 0, -0.1]}>
              <spriteMaterial
                map={glowTexture()}
                color={palette.accent}
                transparent
                opacity={0.3}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>
            <mesh geometry={parts.slab}>
              <meshPhysicalMaterial
                ref={ledger}
                color={body}
                emissive={palette.accent}
                emissiveIntensity={0.08}
                metalness={0.6}
                roughness={0.3}
                clearcoat={1}
                clearcoatRoughness={0.12}
              />
            </mesh>
            {ROWS.map((y, row) => (
              <mesh
                key={row}
                geometry={parts.row}
                position={[-0.08 - 0.07 * (row % 3), y, 0.045]}
                scale={[1.02 - 0.14 * (row % 3), 1, 1]}
              >
                <meshStandardMaterial
                  color={palette.accent}
                  emissive={palette.accent}
                  emissiveIntensity={0.55}
                  metalness={0.3}
                  roughness={0.4}
                />
              </mesh>
            ))}
            {/* The flagged row and its marker, lit in the alert colour while the anomaly pulses. */}
            <mesh geometry={parts.row} position={[-0.08, ROWS[1] ?? 0, 0.06]} scale={[1.2, 1.4, 1]}>
              <meshStandardMaterial
                ref={flagged}
                color={palette.alert}
                emissive={palette.alert}
                emissiveIntensity={0}
              />
            </mesh>
            <mesh geometry={parts.marker} position={[0.6, ROWS[1] ?? 0, 0.065]}>
              <meshStandardMaterial
                ref={flag}
                color={palette.alert}
                emissive={palette.alert}
                emissiveIntensity={0}
              />
            </mesh>
          </group>

          <sprite ref={glow} position={HUB} scale={1.1}>
            <spriteMaterial
              map={glowTexture()}
              color={palette.accent}
              transparent
              opacity={0.8}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
          <mesh geometry={parts.hub} position={HUB}>
            <meshStandardMaterial
              ref={hubMaterial}
              color={palette.accent}
              emissive={palette.accent}
              emissiveIntensity={0.9}
              metalness={0.5}
              roughness={0.2}
            />
          </mesh>
          <sprite ref={flash} position={HUB} visible={false}>
            <spriteMaterial
              ref={flashMaterial}
              map={glowTexture()}
              color={palette.alert}
              transparent
              opacity={0}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
          {[0, 1].map((i) => (
            <mesh
              key={i}
              geometry={parts.ring}
              position={HUB}
              visible={false}
              ref={(mesh) => {
                rings.current[i] = mesh;
              }}
            >
              <meshStandardMaterial
                ref={(material) => {
                  ringMaterials.current[i] = material;
                }}
                color={palette.alert}
                emissive={palette.alert}
                emissiveIntensity={2}
                transparent
                opacity={0}
              />
            </mesh>
          ))}
          <group ref={anomaly} visible={false}>
            <mesh geometry={parts.ball}>
              <meshStandardMaterial
                color={palette.alert}
                emissive={palette.alert}
                emissiveIntensity={2.2}
              />
            </mesh>
            <sprite scale={1}>
              <spriteMaterial
                map={glowTexture()}
                color={palette.alert}
                transparent
                opacity={0.9}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>
          </group>

          {/* The balance in front of the ledger. */}
          <mesh geometry={parts.pole} position={[PIVOT.x, PIVOT.y - 0.55, PIVOT.z]}>
            <meshStandardMaterial {...steel} />
          </mesh>
          <mesh geometry={parts.base} position={[PIVOT.x, PIVOT.y - 1.12, PIVOT.z]}>
            <meshStandardMaterial {...steel} />
          </mesh>
          <group position={PIVOT}>
            <mesh ref={beam} geometry={parts.beam}>
              <meshStandardMaterial
                color={palette.accent}
                emissive={palette.accent}
                emissiveIntensity={0.7}
                metalness={0.6}
                roughness={0.25}
              />
            </mesh>
            <mesh geometry={parts.pivot}>
              <meshStandardMaterial
                color={palette.accent}
                emissive={palette.accent}
                emissiveIntensity={0.8}
                metalness={0.5}
                roughness={0.2}
              />
            </mesh>
            {[0, 1].map((i) => (
              <group
                key={i}
                ref={(group) => {
                  pans.current[i] = group;
                }}
              >
                <mesh
                  geometry={parts.thread}
                  position={left.position}
                  rotation={left.rotation}
                  scale={[1, left.length, 1]}
                >
                  <meshStandardMaterial {...steel} />
                </mesh>
                <mesh
                  geometry={parts.thread}
                  position={right.position}
                  rotation={right.rotation}
                  scale={[1, right.length, 1]}
                >
                  <meshStandardMaterial {...steel} />
                </mesh>
                <mesh geometry={parts.pan} position={[0, -0.37, 0]}>
                  <meshPhysicalMaterial
                    color={palette.accent}
                    metalness={0.8}
                    roughness={0.22}
                    clearcoat={0.8}
                  />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
}
