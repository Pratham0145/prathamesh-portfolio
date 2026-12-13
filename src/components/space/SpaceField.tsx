import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { cameraCurve } from "./journeyPath";
import type { ScenePalette } from "./palette";

const STAR_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uScale;
  uniform float uPixel;
  uniform float uNear;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    // Near stars shrink with distance; the far shell keeps a fixed size in pixels.
    float size = mix(aSize * uPixel, aSize * uScale / max(1.0, -mv.z), uNear);
    float twinkle = 0.78 + 0.22 * sin(uTime * (0.5 + fract(aPhase * 7.13) * 1.6) + aPhase * 6.283);
    gl_PointSize = clamp(size, 1.0, 8.0);
    vColor = aColor;
    // A star smaller than a pixel dims instead of flickering.
    vAlpha = twinkle * clamp(size, 0.3, 1.0);
  }
`;
const STAR_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(vColor, smoothstep(0.5, 0.0, d) * vAlpha);
    #include <colorspace_fragment>
  }
`;

/** How closely the far shell follows the camera: a little under 1, so distant stars still drift slowly (parallax). */
const SHELL_FOLLOW = 0.96;
const SHELL_RADIUS = 120;

function starGeometry(count: number, palette: ScenePalette, place: (out: THREE.Vector3) => void) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const point = new THREE.Vector3();
  const ink = new THREE.Color(palette.ink);
  const hues = palette.layers.map((hue) => new THREE.Color(hue));
  const color = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    place(point);
    positions.set([point.x, point.y, point.z], i * 3);
    color.copy(ink);
    // One star in five leans towards one of the four home hues.
    const hue = hues[Math.floor(Math.random() * hues.length)];
    if (hue && Math.random() < 0.2) color.lerp(hue, 0.6);
    color.multiplyScalar(0.45 + Math.random() * 0.55);
    colors.set([color.r, color.g, color.b], i * 3);
    // Mostly small, a few large.
    sizes[i] = 0.35 + Math.random() ** 3 * 0.65;
    phases[i] = Math.random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  return geometry;
}

const starMaterial = (near: boolean) =>
  new THREE.ShaderMaterial({
    vertexShader: STAR_VERTEX,
    fragmentShader: STAR_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uScale: { value: 400 },
      uPixel: { value: 1 },
      uNear: { value: near ? 1 : 0 },
    },
  });

/**
 * The starfield, in two draw calls: stars scattered around the whole flight path, which slide past as the camera
 * moves, and a far shell that travels with the camera and only drifts. Their different speeds give the parallax.
 */
export function Stars({
  near,
  far,
  palette,
}: {
  near: number;
  far: number;
  palette: ScenePalette;
}) {
  const shell = useRef<THREE.Points>(null);
  const parts = useMemo(() => {
    const offset = new THREE.Vector3();
    const nearGeometry = starGeometry(near, palette, (out) => {
      cameraCurve.getPoint(Math.random(), out);
      out.add(offset.randomDirection().multiplyScalar(7 + Math.random() * 48));
    });
    const farGeometry = starGeometry(far, palette, (out) => {
      out.randomDirection().multiplyScalar(SHELL_RADIUS);
    });
    return {
      nearGeometry,
      farGeometry,
      nearMaterial: starMaterial(true),
      farMaterial: starMaterial(false),
    };
  }, [near, far, palette]);
  useEffect(() => () => Object.values(parts).forEach((part) => part.dispose()), [parts]);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const pixel = state.viewport.dpr;
    for (const material of [parts.nearMaterial, parts.farMaterial]) {
      const { uTime, uScale, uPixel } = material.uniforms;
      if (uTime) uTime.value = time;
      if (uScale) uScale.value = state.size.height * pixel * 0.16;
      if (uPixel) uPixel.value = pixel * 2.4;
    }
    shell.current?.position.copy(state.camera.position).multiplyScalar(SHELL_FOLLOW);
  });

  return (
    <>
      <points geometry={parts.nearGeometry} material={parts.nearMaterial} frustumCulled={false} />
      <points
        ref={shell}
        geometry={parts.farGeometry}
        material={parts.farMaterial}
        frustumCulled={false}
      />
    </>
  );
}

const NEBULA_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
/** A soft cloud: layered noise, warped by itself, faded to nothing at the sprite's edge. */
const NEBULA_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uColor2;
  uniform float uTime;
  uniform float uSeed;
  uniform float uOpacity;
  varying vec2 vUv;
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < OCTAVES; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(17.0, 9.0);
      a *= 0.5;
    }
    return v;
  }
  void main() {
    vec2 p = vUv - 0.5;
    float fall = smoothstep(1.0, 0.15, length(p) * 2.0);
    vec2 q = p * 3.2 + uSeed;
    float warp = fbm(q * 1.6 - uTime * 0.008);
    float n = fbm(q + vec2(uTime * 0.01, -uTime * 0.006) + warp * 0.9);
    float cloud = smoothstep(0.32, 0.8, n) * fall * fall;
    vec3 color = mix(uColor, uColor2, smoothstep(0.35, 0.75, warp));
    gl_FragColor = vec4(color, cloud * uOpacity);
    #include <colorspace_fragment>
  }
`;

/** Nebula clouds along the flight: position, size and which two home hues each blends. */
const NEBULAE: { at: [number, number, number]; size: number; hue: number; second: number }[] = [
  { at: [16, 6, -48], size: 58, hue: 0, second: 1 },
  { at: [-38, -4, -70], size: 64, hue: 1, second: 0 },
  { at: [-2, 26, -105], size: 70, hue: 2, second: 1 },
  { at: [34, -10, -110], size: 66, hue: 3, second: 0 },
  { at: [-14, -16, -150], size: 70, hue: 0, second: 3 },
  { at: [40, 10, -170], size: 72, hue: 1, second: 2 },
  { at: [-34, 12, -205], size: 80, hue: 2, second: 3 },
  { at: [10, -4, -230], size: 90, hue: 3, second: 1 },
];
/** Each cloud is a few sprites of different size, depth and turn, so it has depth as the camera passes. */
const SHEETS = [
  { scale: 1, depth: 0, turn: 0 },
  { scale: 0.7, depth: 5, turn: 1.9 },
  { scale: 1.25, depth: -6, turn: 4.1 },
];
const SHEET_OPACITY = 0.1;

/** Soft colored nebula clouds: transparent shader sprites that always face the camera and fade out as it comes close. */
export function Nebulae({ lite, palette }: { lite: boolean; palette: ScenePalette }) {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const clouds = useMemo(() => NEBULAE.filter((_, i) => !lite || i % 2 === 0), [lite]);
  const sheets = useMemo(() => SHEETS.slice(0, lite ? 2 : 3), [lite]);
  const parts = useMemo(() => {
    const plane = new THREE.PlaneGeometry(1, 1);
    const hue = (index: number) =>
      new THREE.Color(palette.layers[index % Math.max(1, palette.layers.length)] ?? palette.accent);
    const materials = clouds.map((cloud, c) =>
      sheets.map(
        (_, s) =>
          new THREE.ShaderMaterial({
            vertexShader: NEBULA_VERTEX,
            fragmentShader: NEBULA_FRAGMENT,
            defines: { OCTAVES: lite ? 3 : 4 },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: {
              uColor: { value: hue(cloud.hue) },
              uColor2: { value: hue(cloud.second) },
              uTime: { value: 0 },
              uSeed: { value: c * 7.3 + s * 3.1 },
              uOpacity: { value: 0 },
            },
          }),
      ),
    );
    return { plane, materials };
  }, [clouds, sheets, lite, palette]);
  useEffect(
    () => () => {
      parts.plane.dispose();
      parts.materials.flat().forEach((material) => material.dispose());
    },
    [parts],
  );

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    groups.current.forEach((group, c) => {
      const cloud = clouds[c];
      if (!group || !cloud) return;
      group.quaternion.copy(state.camera.quaternion);
      const distance = group.position.distanceTo(state.camera.position);
      // Gone before the camera could fly through a flat sprite, and before the far plane.
      const opacity =
        SHEET_OPACITY *
        THREE.MathUtils.smoothstep(distance, cloud.size * 0.2, cloud.size * 0.6) *
        (1 - THREE.MathUtils.smoothstep(distance, 190, 240));
      group.visible = opacity > 0.002;
      parts.materials[c]?.forEach((material) => {
        const { uTime, uOpacity } = material.uniforms;
        if (uTime) uTime.value = time;
        if (uOpacity) uOpacity.value = opacity;
      });
    });
  });

  return (
    <>
      {clouds.map((cloud, c) => (
        <group
          key={cloud.at.join()}
          position={cloud.at}
          ref={(group) => {
            groups.current[c] = group;
          }}
        >
          {sheets.map((sheet, s) => (
            <mesh
              key={s}
              geometry={parts.plane}
              material={parts.materials[c]?.[s]}
              position={[0, 0, sheet.depth]}
              rotation={[0, 0, sheet.turn]}
              scale={cloud.size * sheet.scale}
              renderOrder={-1}
            />
          ))}
        </group>
      ))}
    </>
  );
}
