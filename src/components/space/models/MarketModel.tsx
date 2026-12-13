import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Gloss, Lit } from "./Lit";
import type { ModelProps } from "./types";
import { cardLines, seeded } from "./parts";

const TILT = 0.52;
const SCOPE = 2.3;
const BEAM = 0.6;
const CARD: [number, number] = [0.6, 0.4];
const TAU = Math.PI * 2;

/** The scope the dish sweeps: rings, a cross and tick marks, flat in the XZ plane. */
function scopeLines(): THREE.BufferGeometry {
  const points: number[] = [];
  for (const radius of [0.75, 1.5, SCOPE]) {
    for (let i = 0; i < 64; i += 1) {
      const a = (i / 64) * TAU;
      const b = ((i + 1) / 64) * TAU;
      points.push(Math.cos(a) * radius, 0, Math.sin(a) * radius);
      points.push(Math.cos(b) * radius, 0, Math.sin(b) * radius);
    }
  }
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * TAU;
    const inner = i % 6 === 0 ? 0.3 : SCOPE - 0.1;
    points.push(Math.cos(a) * inner, 0, Math.sin(a) * inner);
    points.push(Math.cos(a) * (SCOPE + 0.08), 0, Math.sin(a) * (SCOPE + 0.08));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  return geometry;
}

/** Market Pulse: a rotating radar dish whose beam sweeps over drifting competitor cards; a card lights up as the beam passes. */
export function MarketModel({ palette, stop, lite }: ModelProps) {
  const count = lite ? 5 : 8;
  const dish = useRef<THREE.Group>(null);
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  const cards = useRef<(THREE.Group | null)[]>([]);
  const time = useRef(0);
  const sweep = useRef(0);
  const colors = useMemo(
    () => ({ ink: new THREE.Color(palette.ink), accent: new THREE.Color(palette.accent) }),
    [palette],
  );
  const parts = useMemo(() => {
    const profile = Array.from({ length: 7 }, (_, i) => {
      const r = (i / 6) * 0.55;
      return new THREE.Vector2(r, r * r * 0.9);
    });
    const stem = new THREE.BufferGeometry();
    stem.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, -1, 0], 3));
    return {
      scope: scopeLines(),
      bowl: new THREE.LatheGeometry(profile, 20),
      fan: new THREE.CircleGeometry(SCOPE, 20, -BEAM, BEAM),
      card: cardLines(CARD[0], CARD[1], 2, 3),
      fill: new THREE.PlaneGeometry(CARD[0], CARD[1]),
      stem,
    };
  }, []);
  const materials = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        fill: new THREE.MeshBasicMaterial({
          color: palette.ink,
          transparent: true,
          opacity: 0.08,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
        line: new THREE.LineBasicMaterial({ color: palette.ink, transparent: true, opacity: 0.6 }),
      })),
    [count, palette],
  );
  useEffect(() => () => Object.values(parts).forEach((geometry) => geometry.dispose()), [parts]);
  useEffect(
    () => () =>
      materials.forEach((pair) => {
        pair.fill.dispose();
        pair.line.dispose();
      }),
    [materials],
  );

  useFrame((_, delta) => {
    const state = stop.current;
    if (!state?.shown) return;
    const near = state.near;
    const dt = Math.min(delta, 0.05);
    time.current += dt;
    sweep.current = (sweep.current + dt * (0.7 + 0.5 * near)) % TAU;
    const t = time.current;
    if (dish.current) dish.current.rotation.y = sweep.current;
    if (beam.current) beam.current.opacity = 0.16 + 0.12 * near;
    cards.current.forEach((card, i) => {
      const pair = materials[i];
      if (!card || !pair) return;
      // Angles run the way the dish turns, so the beam catches each card once a turn.
      const angle =
        (seeded(i, 1) * 0.5 + i / count) * TAU +
        t * 0.05 * (i % 2 ? 1 : -1) +
        Math.sin(t * 0.3 + i);
      const radius = 1 + seeded(i, 2) * 1.15;
      const height = 0.5 + seeded(i, 3) * 0.55 + Math.sin(t * 0.8 + i * 1.3) * 0.08;
      card.position.set(Math.cos(angle) * radius, height, -Math.sin(angle) * radius);
      const stem = card.children[2];
      if (stem) stem.scale.y = height - CARD[1] / 2;
      const behind = (((sweep.current - angle) % TAU) + TAU) % TAU;
      const lit = Math.exp(-behind * 1.5);
      pair.line.color.copy(colors.ink).lerp(colors.accent, lit);
      pair.line.opacity = 0.5 + 0.5 * lit;
      pair.fill.color.copy(pair.line.color);
      pair.fill.opacity = 0.07 + 0.3 * lit;
      card.scale.setScalar(1 + 0.18 * lit);
    });
  });

  return (
    <group rotation={[TILT, 0, 0]} position={[0, -0.35, 0]}>
      <lineSegments geometry={parts.scope}>
        <lineBasicMaterial color={palette.ink} transparent opacity={0.35} />
      </lineSegments>
      <group ref={dish}>
        <mesh geometry={parts.fan} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <meshBasicMaterial
            ref={beam}
            color={palette.accent}
            transparent
            opacity={0.16}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.2, 0.26, 0.12, 12]} />
          <meshBasicMaterial color={palette.ink} wireframe transparent opacity={0.5} />
        </mesh>
        <mesh position={[0, 0.34, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.5, 8]} />
          <Lit color={palette.ink} glow={0.25} />
        </mesh>
        <group position={[0, 0.62, 0]} rotation={[0, 0, -1.05]}>
          <mesh geometry={parts.bowl}>
            <Gloss color={palette.ink} twoSided />
          </mesh>
          <mesh geometry={parts.bowl}>
            <meshBasicMaterial color={palette.accent} wireframe transparent opacity={0.75} />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.48, 6]} />
            <Lit color={palette.ink} glow={0.25} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <sphereGeometry args={[0.055, 12, 12]} />
            <Lit color={palette.accent} />
          </mesh>
        </group>
      </group>
      {materials.map((pair, i) => (
        <group
          key={i}
          ref={(group) => {
            cards.current[i] = group;
          }}
          rotation={[-TILT, 0, 0]}
        >
          <mesh geometry={parts.fill} material={pair.fill} />
          <lineSegments geometry={parts.card} material={pair.line} />
          <lineSegments
            geometry={parts.stem}
            material={pair.line}
            position={[0, -CARD[1] / 2, 0]}
            rotation={[TILT, 0, 0]}
          />
        </group>
      ))}
    </group>
  );
}
