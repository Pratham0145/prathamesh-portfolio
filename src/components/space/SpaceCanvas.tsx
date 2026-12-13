import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor, useProgress } from "@react-three/drei";
import { Bloom, EffectComposer, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { layerColors, skillColors, themeToken } from "@/lib/sceneColors";
import { layerMix } from "@/lib/layers";
import {
  SEGMENTS,
  cameraCurve,
  focusCurve,
  focusPoints,
  objectOffset,
  stopPlace,
} from "./journeyPath";
import { Slot } from "./Slot";
import type { ScenePalette } from "./palette";
import { ProjectModels } from "./ProjectModels";
import { HeroCore } from "./HeroCore";
import { Nebulae, Stars } from "./SpaceField";
import { CompanyNebula } from "./CompanyNebula";
import { SkillField } from "./SkillField";
import { SkillSolids } from "./SkillSolids";
import { InspectPicker } from "./InspectPicker";
import { applyInspect } from "@/lib/inspect";
import { applyExplore } from "@/lib/explore";
import { stopShown, type StopSpot } from "@/lib/projectStops";
import {
  deviceHints,
  lowerQuality,
  maxDpr,
  particleDensity,
  scaledCount,
} from "@/lib/sceneQuality";
import { Reflected } from "./Reflected";
import { Stage, type StageAnchor } from "./Stage";
import { STAGE_DROP, HERO_DROP, HERO_REACH } from "./stagePlaces";

type Palette = ScenePalette;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** The box explore mode keeps the camera in: the tour's path with room to spare on every side. */
const EXPLORE_BOUNDS = new THREE.Box3()
  .setFromPoints(cameraCurve.getPoints(200))
  .expandByScalar(14);

/** Flies the camera along the path from the scroll progress ref, with gentle damping and a slight roll through the bends. */
function Rig({ progress }: { progress: RefObject<number> }) {
  const camera = useThree((state) => state.camera);
  const damped = useRef(progress.current ?? 0);
  const look = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    damped.current += ((progress.current ?? 0) - damped.current) * (1 - Math.exp(-4 * dt));
    const t = clamp01(damped.current);
    cameraCurve.getPoint(t, camera.position);
    focusCurve.getPoint(t, look);
    // Explore mode lets the visitor fly freely from where the tour is; inspect mode then blends in toward a clicked object.
    const exploring = applyExplore(camera as THREE.PerspectiveCamera, look, delta, EXPLORE_BOUNDS);
    const inspecting = Math.max(
      exploring,
      applyInspect(camera as THREE.PerspectiveCamera, look, delta),
    );
    camera.lookAt(look);
    // Zero at every waypoint, so the opening and every stop are seen level; it leans one way, then the other, in between.
    camera.rotation.z += Math.sin(t * SEGMENTS * Math.PI) * 0.07 * (1 - inspecting);
  });
  return null;
}

const HAZE = 0.007;

/**
 * Blends the four home hues along the flight, from the scroll progress ref, into `tint`, then colors the fog and the canvas clear color
 * with a faint haze of it. The canvas is screen-blended over the page, so the haze adds to the sky gradient.
 */
function Atmosphere({
  progress,
  palette,
  tint,
}: {
  progress: RefObject<number>;
  palette: Palette;
  tint: THREE.Color;
}) {
  const hues = useMemo(() => palette.layers.map((hue) => new THREE.Color(hue)), [palette]);
  const target = useMemo(() => new THREE.Color(), []);
  const haze = useMemo(() => new THREE.Color(), []);
  useFrame((state, delta) => {
    const first = hues[0];
    if (!first) return;
    const mix = layerMix(progress.current ?? 0, hues.length);
    target
      .copy(hues[mix.from % hues.length] ?? first)
      .lerp(hues[mix.to % hues.length] ?? first, mix.amount);
    tint.lerp(target, 1 - Math.exp(-4 * Math.min(delta, 0.05)));
    haze.copy(tint).multiplyScalar(HAZE);
    if (state.scene.fog) state.scene.fog.color.copy(haze);
    state.gl.setClearColor(haze, 1);
  });
  return null;
}

/** Subtle dust close to the camera path, so flying reads as movement. It takes on the current hue. */
function Dust({ count, palette, tint }: { count: number; palette: Palette; tint: THREE.Color }) {
  const material = useRef<THREE.PointsMaterial>(null);
  const ink = useMemo(() => new THREE.Color(palette.ink), [palette]);
  useFrame(() => {
    material.current?.color.copy(ink).lerp(tint, 0.55);
  });
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const point = new THREE.Vector3();
    const offset = new THREE.Vector3();
    for (let i = 0; i < count; i += 1) {
      cameraCurve.getPoint(Math.random(), point);
      offset.randomDirection().multiplyScalar(3 + Math.random() * 9);
      positions.set([point.x + offset.x, point.y + offset.y * 0.7, point.z + offset.z - 6], i * 3);
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return result;
  }, [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <points geometry={geometry}>
      <pointsMaterial
        ref={material}
        color={palette.ink}
        size={0.06}
        sizeAttenuation
        transparent
        opacity={0.75}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function Scene({
  progress,
  lite,
  density,
  simple,
  palette,
  spots,
}: {
  progress: RefObject<number>;
  lite: boolean;
  /** True once the frame rate has dropped: the floor loses its mirror image and shadow. */
  simple: boolean;
  density: number;
  palette: Palette;
  spots: StopSpot[];
}) {
  const size = useThree((state) => state.size);
  const aspect = size.width / Math.max(1, size.height);
  const placement = useMemo(() => objectOffset(aspect), [aspect]);
  const heroPlace = useMemo(() => {
    const focus = focusPoints[0] ?? new THREE.Vector3();
    return new THREE.Vector3(...placement.offset).add(focus);
  }, [placement]);
  // Particle budgets, scaled to the device: the opening cloud runs on the GPU (about 32k on desktop, 4k on phones).
  const cloudCount = scaledCount(lite ? 4000 : 32000, density);
  const dustCount = scaledCount(lite ? 160 : 600, density);
  const nearStars = scaledCount(lite ? 900 : 3600, density);
  const farStars = scaledCount(lite ? 700 : 2400, density);
  const tint = useMemo(() => new THREE.Color(palette.accent), [palette]);
  // The places the floor and lights can stand: under the opening core, then under each project model.
  const anchors = useMemo<StageAnchor[]>(() => {
    const hue = (index: number) => palette.layers[index % palette.layers.length] ?? palette.accent;
    return [
      {
        position: heroPlace,
        // Turned to face the camera at the opening, like the project stops.
        quaternion: new THREE.Quaternion().setFromRotationMatrix(
          new THREE.Matrix4().lookAt(
            cameraCurve.getPoint(0),
            heroPlace,
            new THREE.Vector3(0, 1, 0),
          ),
        ),
        hue: hue(0),
        drop: HERO_DROP,
        shown: (at) => THREE.MathUtils.smoothstep(HERO_REACH - at, 0, HERO_REACH * 0.3),
      },
      ...spots.map((spot) => ({
        ...stopPlace(spot.stop, aspect),
        hue: hue(spot.hue),
        drop: STAGE_DROP[spot.scene],
        shown: (at: number) => stopShown(at, spot.at),
      })),
    ];
  }, [heroPlace, spots, aspect, palette]);
  return (
    <>
      <fog attach="fog" args={[0x000000, 9, 30]} />
      {/* Image-based light from code-built panels, drawn once: no HDR file is downloaded. */}
      <Environment resolution={lite ? 64 : 256} frames={1}>
        <Lightformer
          form="rect"
          intensity={3}
          color={palette.ink}
          position={[0, 6, 2]}
          rotation-x={Math.PI / 2}
          scale={[9, 9, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color={palette.layers[0] ?? palette.accent}
          position={[-7, 1, 2]}
          rotation-y={Math.PI / 2}
          scale={[7, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color={palette.layers[1] ?? palette.accent}
          position={[7, 0, -2]}
          rotation-y={-Math.PI / 2}
          scale={[7, 3, 1]}
        />
        <Lightformer
          form="ring"
          intensity={4}
          color={palette.ink}
          position={[0, 1.5, 8]}
          scale={3}
        />
      </Environment>
      <Stage
        anchors={anchors}
        progress={progress}
        scale={placement.scale}
        lite={lite || simple}
        ink={palette.ink}
      />
      <Atmosphere progress={progress} palette={palette} tint={tint} />
      <Rig progress={progress} />
      {!lite && <InspectPicker />}
      <Nebulae lite={lite} palette={palette} />
      <Stars near={nearStars} far={farStars} palette={palette} />
      <CompanyNebula palette={palette} steps={lite ? 14 : density < 1 ? 18 : 28} />
      {lite ? (
        <SkillField lite={lite} palette={palette} aspect={aspect} />
      ) : (
        <SkillSolids palette={palette} aspect={aspect} />
      )}
      <Slot
        at={0}
        reach={HERO_REACH}
        progress={progress}
        position={heroPlace}
        scale={placement.scale}
      >
        <Reflected>
          <HeroCore count={cloudCount} palette={palette} lite={lite} progress={progress} />
        </Reflected>
      </Slot>
      <Dust count={dustCount} palette={palette} tint={tint} />
      <ProjectModels
        spots={spots}
        progress={progress}
        palette={palette}
        aspect={aspect}
        lite={lite}
      />
    </>
  );
}

export interface SpaceCanvasProps {
  progress: RefObject<number>;
  /** Where each project model floats. */
  spots: StopSpot[];
  /** Simplified scene for phones: fewer particles, no bloom. */
  lite: boolean;
  /** False while the scene should not draw; rendering stops. */
  running: boolean;
  shown: boolean;
  onReady: () => void;
  onLoad: (percent: number) => void;
}

/** Fixed full-screen space scene behind the whole home page. The camera follows the scroll progress ref. */
export default function SpaceCanvas({
  progress,
  spots,
  lite,
  running,
  shown,
  onReady,
  onLoad,
}: SpaceCanvasProps) {
  const [tabVisible, setTabVisible] = useState(true);
  // The frame rate decides the pixel ratio first, then whether effects and particle counts are cut.
  const [quality, setQuality] = useState(() => ({ dpr: maxDpr(lite), low: false }));
  const low = quality.low;
  const [created, setCreated] = useState(false);
  const { active, progress: loaded } = useProgress();
  const hints = useMemo(deviceHints, []);
  const density = particleDensity(hints, low);
  const palette = useMemo<Palette>(() => {
    const layers = layerColors();
    return {
      ink: themeToken("--foreground"),
      accent: layers[0] ?? themeToken("--primary"),
      alert: themeToken("--destructive"),
      dim: themeToken("--muted-foreground"),
      layers,
      skills: skillColors(),
    };
  }, []);

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);
  useEffect(() => {
    onLoad(active ? loaded : 100);
    if (created && !active) onReady();
  }, [active, loaded, created, onLoad, onReady]);

  return (
    <div
      aria-hidden
      data-space-canvas
      data-shown={shown}
      data-quality={low ? "low" : "high"}
      data-density={density}
      data-dpr={quality.dpr}
      data-lite={lite}
      className="space-canvas pointer-events-none fixed inset-0 z-0"
    >
      <Canvas
        frameloop={running && tabVisible ? "always" : "never"}
        camera={{ position: [0, 0, 8], fov: 45, near: 0.1, far: 260 }}
        dpr={[1, quality.dpr]}
        // Without the effects pass (phones, or after a frame-rate drop) the renderer tone-maps and smooths edges itself.
        gl={{
          antialias: !lite,
          alpha: false,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 1);
          setCreated(true);
        }}
      >
        <PerformanceMonitor onDecline={() => setQuality(lowerQuality)} />
        <Scene
          progress={progress}
          lite={lite}
          density={density}
          simple={low}
          palette={palette}
          spots={spots}
        />
        {!lite && !low && (
          <EffectComposer multisampling={4}>
            <Bloom mipmapBlur intensity={0.75} luminanceThreshold={0.18} luminanceSmoothing={0.5} />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
