import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { ModelProps } from "./types";
import { seeded } from "./parts";
import { useDisposeGeometries, useSolidShell } from "./solidKit";

const TILT = 0.52;
const SCOPE = 2.3;
const BEAM = 0.6;
const CARD: [number, number, number] = [0.6, 0.4, 0.03];
const TAU = Math.PI * 2;
const COUNT = 8;
const TICKS = 24;

/**
 * Market Pulse as a solid object: a metal radar dish on a glass scope disc, its beam sweeping over competitor cards
 * (beveled slabs with raised bars) that light up as the beam passes. Click to inspect; drag turns the whole scope.
 */
export function MarketSolidModel({ palette, stop, title, subtitle }: ModelProps) {
  const { root, pivot, hit, lift } = useSolidShell({
    id: "project:radar",
    title,
    subtitle,
    fallback: "Market Pulse",
    radius: 2.9,
  });
  const dish = useRef<THREE.Group>(null);
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  const feed = useRef<THREE.MeshStandardMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  const cards = useRef<(THREE.Group | null)[]>([]);
  const stems = useRef<(THREE.Mesh | null)[]>([]);
  const ticks = useRef<THREE.InstancedMesh>(null);
  const time = useRef(0);
  const sweep = useRef(0);
  const colors = useMemo(() => {
    const ink = new THREE.Color(palette.ink);
    const accent = new THREE.Color(palette.accent);
    return { ink, accent, body: accent.clone().lerp(new THREE.Color("#05070d"), 0.84) };
  }, [palette]);
  const parts = useMemo(() => {
    const outer = Array.from({ length: 9 }, (_, i) => {
      const r = (i / 8) * 0.55;
      return new THREE.Vector2(r, r * r * 0.9);
    });
    return {
      disc: new THREE.CylinderGeometry(SCOPE + 0.14, SCOPE + 0.14, 0.05, 80),
      rings: [0.75, 1.5, SCOPE].map((r) => new THREE.TorusGeometry(r, 0.01, 8, 128)),
      tick: new RoundedBoxGeometry(0.12, 0.02, 0.02, 2, 0.008),
      fan: new THREE.CircleGeometry(SCOPE, 24, -BEAM, BEAM),
      pedestal: new THREE.CylinderGeometry(0.2, 0.28, 0.14, 28),
      mast: new THREE.CylinderGeometry(0.035, 0.045, 0.5, 14),
      bowl: new THREE.LatheGeometry(outer, 40),
      rim: new THREE.TorusGeometry(0.55, 0.02, 10, 48),
      arm: new THREE.CylinderGeometry(0.012, 0.012, 0.48, 8),
      feed: new THREE.SphereGeometry(0.06, 16, 12),
      card: new RoundedBoxGeometry(CARD[0], CARD[1], CARD[2], 3, 0.025),
      line: new RoundedBoxGeometry(1, 0.028, 0.016, 2, 0.008),
      bar: new RoundedBoxGeometry(0.07, 1, 0.02, 2, 0.01),
      stem: new THREE.CylinderGeometry(0.008, 0.008, 1, 6),
    };
  }, []);
  const cardMaterials = useMemo(
    () =>
      Array.from({ length: COUNT }, () => ({
        body: new THREE.MeshPhysicalMaterial({
          color: colors.body,
          metalness: 0.5,
          roughness: 0.34,
          clearcoat: 0.7,
          clearcoatRoughness: 0.2,
          emissive: colors.ink,
          emissiveIntensity: 0,
        }),
        trim: new THREE.MeshStandardMaterial({
          color: colors.ink,
          emissive: colors.ink,
          emissiveIntensity: 0.25,
          metalness: 0.25,
          roughness: 0.4,
        }),
      })),
    [colors],
  );
  useDisposeGeometries(parts);
  useEffect(
    () => () =>
      cardMaterials.forEach((pair) => {
        pair.body.dispose();
        pair.trim.dispose();
      }),
    [cardMaterials],
  );
  useEffect(() => {
    const mesh = ticks.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < TICKS; i += 1) {
      const angle = (i / TICKS) * TAU;
      const radius = SCOPE + (i % 6 === 0 ? 0.02 : 0.06);
      dummy.position.set(Math.cos(angle) * radius, 0.03, Math.sin(angle) * radius);
      dummy.rotation.set(0, -angle, 0);
      dummy.scale.set(i % 6 === 0 ? 1.8 : 1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    const state = stop.current;
    if (!state?.shown) return;
    const dt = Math.min(delta, 0.05);
    const near = state.near;
    const lit = lift(dt);
    time.current += dt;
    sweep.current = (sweep.current + dt * (0.7 + 0.5 * near)) % TAU;
    const t = time.current;
    if (dish.current) dish.current.rotation.y = sweep.current;
    if (beam.current) beam.current.opacity = 0.16 + 0.12 * near + 0.1 * lit;
    if (feed.current) feed.current.emissiveIntensity = 1.2 + 0.8 * Math.sin(t * 3) + 1.2 * lit;
    if (light.current) light.current.intensity = 4 + 3 * near + 3 * lit;
    cards.current.forEach((card, i) => {
      const pair = cardMaterials[i];
      if (!card || !pair) return;
      // Angles run the way the dish turns, so the beam catches each card once a turn.
      const angle =
        (seeded(i, 1) * 0.5 + i / COUNT) * TAU +
        t * 0.05 * (i % 2 ? 1 : -1) +
        Math.sin(t * 0.3 + i);
      const radius = 1 + seeded(i, 2) * 1.15;
      const height = 0.5 + seeded(i, 3) * 0.55 + Math.sin(t * 0.8 + i * 1.3) * 0.08;
      card.position.set(Math.cos(angle) * radius, height, -Math.sin(angle) * radius);
      const stem = stems.current[i];
      if (stem) {
        // The stem hangs straight down in the scope's space from the card's bottom edge.
        stem.scale.y = height - CARD[1] / 2;
        stem.position.y = -stem.scale.y / 2;
      }
      const behind = (((sweep.current - angle) % TAU) + TAU) % TAU;
      const glow = Math.exp(-behind * 1.5);
      pair.trim.color.copy(colors.ink).lerp(colors.accent, glow);
      pair.trim.emissive.copy(pair.trim.color);
      pair.trim.emissiveIntensity = 0.25 + 1.6 * glow;
      pair.body.emissive.copy(colors.accent);
      pair.body.emissiveIntensity = 0.5 * glow;
      card.scale.setScalar(1 + 0.18 * glow);
    });
  });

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
          position={[0, 1.2, 0]}
        />
        <group rotation={[TILT, 0, 0]} position={[0, -0.35, 0]}>
          <mesh geometry={parts.disc} position={[0, -0.03, 0]}>
            <meshPhysicalMaterial
              color={colors.body}
              metalness={0.6}
              roughness={0.3}
              clearcoat={1}
              clearcoatRoughness={0.1}
            />
          </mesh>
          {parts.rings.map((ring, i) => (
            <mesh key={i} geometry={ring} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
              <meshStandardMaterial
                color={colors.ink}
                emissive={colors.ink}
                emissiveIntensity={0.35}
                metalness={0.7}
                roughness={0.3}
              />
            </mesh>
          ))}
          <instancedMesh ref={ticks} args={[parts.tick, undefined, TICKS]} frustumCulled={false}>
            <meshStandardMaterial
              color={colors.ink}
              emissive={colors.ink}
              emissiveIntensity={0.4}
            />
          </instancedMesh>

          <group ref={dish}>
            <mesh geometry={parts.fan} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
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
            <mesh geometry={parts.pedestal} position={[0, 0.07, 0]}>
              <meshStandardMaterial color={colors.ink} metalness={0.85} roughness={0.28} />
            </mesh>
            <mesh geometry={parts.mast} position={[0, 0.38, 0]}>
              <meshStandardMaterial color={colors.ink} metalness={0.85} roughness={0.25} />
            </mesh>
            <group position={[0, 0.66, 0]} rotation={[0, 0, -1.05]}>
              <mesh geometry={parts.bowl}>
                <meshPhysicalMaterial
                  color={colors.ink}
                  metalness={0.8}
                  roughness={0.24}
                  clearcoat={0.6}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh geometry={parts.rim} position={[0, 0.272, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <meshStandardMaterial
                  color={colors.accent}
                  emissive={colors.accent}
                  emissiveIntensity={0.8}
                  metalness={0.5}
                  roughness={0.3}
                />
              </mesh>
              <mesh geometry={parts.arm} position={[0, 0.24, 0]}>
                <meshStandardMaterial color={colors.ink} metalness={0.9} roughness={0.25} />
              </mesh>
              <mesh geometry={parts.feed} position={[0, 0.5, 0]}>
                <meshStandardMaterial
                  ref={feed}
                  color={colors.accent}
                  emissive={colors.accent}
                  emissiveIntensity={1.4}
                />
              </mesh>
            </group>
          </group>

          {cardMaterials.map((pair, i) => (
            <group
              key={i}
              ref={(group) => {
                cards.current[i] = group;
              }}
              rotation={[-TILT, 0, 0]}
            >
              <mesh geometry={parts.card} material={pair.body} />
              <mesh
                geometry={parts.line}
                material={pair.trim}
                position={[-0.14, 0.13, 0.02]}
                scale={[0.2, 1, 1]}
              />
              <mesh
                geometry={parts.line}
                material={pair.trim}
                position={[-0.17, 0.05, 0.02]}
                scale={[0.26, 1, 1]}
              />
              <mesh
                geometry={parts.line}
                material={pair.trim}
                position={[-0.15, -0.02, 0.02]}
                scale={[0.22, 1, 1]}
              />
              {[0.1, 0.17, 0.13].map((height, b) => (
                <mesh
                  key={b}
                  geometry={parts.bar}
                  material={pair.trim}
                  position={[0.1 + b * 0.09, -0.16 + height / 2, 0.02]}
                  scale={[1, height, 1]}
                />
              ))}
              <group position={[0, -CARD[1] / 2, 0]} rotation={[TILT, 0, 0]}>
                <mesh
                  ref={(mesh) => {
                    stems.current[i] = mesh;
                  }}
                  geometry={parts.stem}
                  material={pair.trim}
                />
              </group>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
