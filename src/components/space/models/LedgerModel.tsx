import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Lit } from "./Lit";
import type { ModelProps } from "./types";
import { cardLines, glowTexture, ringLine } from "./parts";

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
/** Height of the ledger's text rows, matching cardLines(1.5, 1.9, 4). */
const ROWS = [0.247, -0.076, -0.399, -0.722];
/** The model is drawn larger than its parts are written: about 1.6x, a little less on narrow phones so it stays in view. */
const SIZE = { wide: 1.6, narrow: 1.25 };

/** Billing reconciliation: three bright record streams converge on a glowing ledger with a balance; every few seconds a flagged anomaly rides in and the ledger pulses in the alert color. */
export function LedgerModel({ palette, stop, lite }: ModelProps) {
  const perStream = lite ? 8 : 13;
  const narrow = useThree((state) => state.size.width / Math.max(1, state.size.height) < 0.7);
  const count = perStream * SOURCES.length;
  const records = useRef<THREE.InstancedMesh>(null);
  const beam = useRef<THREE.Mesh>(null);
  const pans = useRef<(THREE.Group | null)[]>([]);
  const anomaly = useRef<THREE.Group>(null);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const ringMaterials = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const flag = useRef<THREE.MeshBasicMaterial>(null);
  const flagged = useRef<THREE.MeshBasicMaterial>(null);
  const flash = useRef<THREE.Sprite>(null);
  const flashMaterial = useRef<THREE.SpriteMaterial>(null);
  const glow = useRef<THREE.Sprite>(null);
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
  const parts = useMemo(() => {
    const points: number[] = [];
    for (const curve of curves) {
      const samples = curve.getPoints(24);
      for (let i = 0; i < samples.length - 1; i += 1) {
        const a = samples[i];
        const b = samples[i + 1];
        if (a && b) points.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    const paths = new THREE.BufferGeometry();
    paths.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    const cord = new THREE.BufferGeometry();
    cord.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([0, 0, 0, -0.2, -0.36, 0, 0, 0, 0, 0.2, -0.36, 0], 3),
    );
    return {
      paths,
      cord,
      record: new THREE.BoxGeometry(0.13, 0.08, 0.03),
      ledger: cardLines(1.5, 1.9, 4),
      page: new THREE.PlaneGeometry(1.5, 1.9),
      pan: ringLine(0.2, 28),
      card: cardLines(0.42, 0.28, 2),
      dial: ringLine(0.17, 28),
    };
  }, [curves]);
  useEffect(() => () => Object.values(parts).forEach((geometry) => geometry.dispose()), [parts]);
  useEffect(() => {
    const mesh = records.current;
    if (!mesh) return;
    const ink = new THREE.Color(palette.ink);
    const accent = new THREE.Color(palette.accent);
    // Brighter than the theme colors, so the streams glow as strongly as the other models.
    const tints = [
      accent.clone().multiplyScalar(1.6),
      ink.clone().multiplyScalar(1.2),
      ink.clone().lerp(accent, 0.6).multiplyScalar(1.5),
    ];
    for (let i = 0; i < count; i += 1) mesh.setColorAt(i, tints[i % SOURCES.length] ?? ink);
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [palette, count]);

  useFrame((_, delta) => {
    const state = stop.current;
    if (!state?.shown) return;
    const near = state.near;
    time.current += Math.min(delta, 0.05) * (1 + near * 0.7);
    const t = time.current;
    const { dummy, point } = tools;

    // Records flow down their stream and shrink into the ledger.
    const mesh = records.current;
    if (mesh) {
      for (let i = 0; i < count; i += 1) {
        const curve = curves[i % SOURCES.length];
        if (!curve) continue;
        const u = (t * 0.2 + Math.floor(i / SOURCES.length) / perStream + (i % 3) * 0.11) % 1;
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
    if (flag.current) flag.current.opacity = blink;
    if (flagged.current) flagged.current.opacity = blink * 0.75;
    const tip = Math.sin(t * 0.7) * 0.05 + (pulse >= 0 ? Math.sin(pulse * Math.PI) * 0.2 : 0);
    if (beam.current) beam.current.rotation.z = tip;
    pans.current.forEach((pan, i) => {
      const side = i ? 1 : -1;
      pan?.position.set(side * ARM * Math.cos(tip), side * ARM * Math.sin(tip), 0);
    });
    glow.current?.scale.setScalar(1.6 + 0.6 * near + 0.15 * Math.sin(t * 2));
  });

  return (
    <group scale={narrow ? SIZE.narrow : SIZE.wide} position={[narrow ? 0 : -0.3, 0, 0]}>
      <lineSegments geometry={parts.paths}>
        <lineBasicMaterial color={palette.accent} transparent opacity={0.85} toneMapped={false} />
      </lineSegments>
      <instancedMesh ref={records} args={[parts.record, undefined, count]} frustumCulled={false}>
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
            <lineSegments geometry={parts.card}>
              <lineBasicMaterial color={palette.accent} />
            </lineSegments>
          )}
          {i === 1 && (
            <>
              <lineLoop geometry={parts.dial} rotation={[Math.PI / 2, 0, 0]}>
                <lineBasicMaterial color={palette.ink} />
              </lineLoop>
              <mesh rotation={[0, 0, -0.6]} position={[0.03, 0.04, 0]}>
                <boxGeometry args={[0.012, 0.16, 0.012]} />
                <meshBasicMaterial color={palette.accent} />
              </mesh>
            </>
          )}
          {i === 2 &&
            [0.1, 0.2, 0.14, 0.26].map((height, b) => (
              <mesh key={b} position={[-0.15 + b * 0.1, height / 2 - 0.13, 0]}>
                <boxGeometry args={[0.06, height, 0.06]} />
                <meshBasicMaterial color={b % 2 ? palette.accent : palette.ink} wireframe />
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
        <mesh geometry={parts.page}>
          <meshBasicMaterial
            color={palette.accent}
            transparent
            opacity={0.16}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <lineSegments geometry={parts.ledger}>
          <lineBasicMaterial color={palette.ink} toneMapped={false} />
        </lineSegments>
        {ROWS.map((y, row) => (
          <mesh key={row} position={[-0.08 - 0.07 * (row % 3), y, 0.005]}>
            <planeGeometry args={[1.02 - 0.14 * (row % 3), 0.1]} />
            <meshBasicMaterial
              color={palette.accent}
              transparent
              opacity={0.34}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        ))}
        {/* The flagged row and its marker, lit in the alert color while the anomaly pulses. */}
        <mesh position={[-0.08, ROWS[1] ?? 0, 0.01]}>
          <planeGeometry args={[1.2, 0.16]} />
          <meshBasicMaterial
            ref={flagged}
            color={palette.alert}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0.6, ROWS[1] ?? 0, 0.015]}>
          <planeGeometry args={[0.2, 0.2]} />
          <meshBasicMaterial
            ref={flag}
            color={palette.alert}
            transparent
            opacity={0}
            toneMapped={false}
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
      <mesh position={HUB}>
        <octahedronGeometry args={[0.13, 0]} />
        <Lit color={palette.accent} glow={0.7} toneMapped={false} />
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
          position={HUB}
          visible={false}
          ref={(mesh) => {
            rings.current[i] = mesh;
          }}
        >
          <torusGeometry args={[0.5, 0.03, 8, 64]} />
          <meshBasicMaterial
            ref={(material) => {
              ringMaterials.current[i] = material;
            }}
            color={palette.alert}
            transparent
            opacity={0}
            toneMapped={false}
          />
        </mesh>
      ))}
      <group ref={anomaly} visible={false}>
        <mesh>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshBasicMaterial color={palette.alert} toneMapped={false} />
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
      <mesh position={[PIVOT.x, PIVOT.y - 0.55, PIVOT.z]}>
        <cylinderGeometry args={[0.025, 0.025, 1.1, 8]} />
        <Lit color={palette.ink} glow={0.6} toneMapped={false} />
      </mesh>
      <mesh position={[PIVOT.x, PIVOT.y - 1.12, PIVOT.z]}>
        <cylinderGeometry args={[0.2, 0.26, 0.06, 16]} />
        <meshBasicMaterial color={palette.ink} wireframe transparent opacity={0.6} />
      </mesh>
      <group position={PIVOT}>
        <mesh ref={beam}>
          <boxGeometry args={[ARM * 2, 0.04, 0.04]} />
          <Lit color={palette.accent} glow={0.7} toneMapped={false} />
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.07, 0]} />
          <Lit color={palette.accent} glow={0.7} />
        </mesh>
        {[0, 1].map((i) => (
          <group
            key={i}
            ref={(group) => {
              pans.current[i] = group;
            }}
          >
            <lineSegments geometry={parts.cord}>
              <lineBasicMaterial color={palette.ink} transparent opacity={0.7} />
            </lineSegments>
            <lineLoop geometry={parts.pan} position={[0, -0.36, 0]}>
              <lineBasicMaterial color={palette.accent} />
            </lineLoop>
          </group>
        ))}
      </group>
    </group>
  );
}
