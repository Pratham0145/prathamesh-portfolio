import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { COMPANY_CENTER, COMPANY_RADIUS } from "./journeyPath";
import type { ScenePalette } from "./palette";

const VERTEX = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;
/**
 * A cloud with real depth: each pixel's ray is marched through a ball of 3D noise, adding up glow and
 * losing light as it goes, so the cloud has thick and thin parts and can be flown into.
 */
const FRAGMENT = /* glsl */ `
  uniform vec3 uCenter;
  uniform float uRadius;
  uniform vec3 uColor;
  uniform vec3 uColor2;
  uniform float uTime;
  uniform float uOpacity;
  varying vec3 vWorld;
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z
    );
  }
  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < OCTAVES; i++) {
      v += a * noise(p);
      p = p * 2.02 + vec3(13.1, 7.7, 3.3);
      a *= 0.5;
    }
    return v;
  }
  void main() {
    vec3 ro = cameraPosition;
    vec3 rd = normalize(vWorld - ro);
    vec3 oc = ro - uCenter;
    float b = dot(oc, rd);
    float h = b * b - (dot(oc, oc) - uRadius * uRadius);
    if (h < 0.0) discard;
    h = sqrt(h);
    float t0 = max(-b - h, 0.0);
    float t1 = -b + h;
    if (t1 <= t0) discard;
    float stride = (t1 - t0) / float(STEPS);
    // Each pixel starts at a slightly different depth, which hides the steps.
    float t = t0 + stride * hash(vec3(gl_FragCoord.xy, 1.0));
    vec3 glow = vec3(0.0);
    float through = 1.0;
    vec3 drift = vec3(0.0, uTime * 0.012, uTime * 0.008);
    for (int i = 0; i < STEPS; i++) {
      vec3 q = ro + rd * t - uCenter;
      float shape = 1.0 - smoothstep(0.3, 1.0, length(q) / uRadius);
      float n = fbm(q * 0.11 + drift);
      float density = smoothstep(0.52, 0.86, n * 0.92 + shape * 0.34) * shape;
      // A clear pocket around the camera, so the cloud is seen around it rather than as flat haze.
      density *= smoothstep(4.0, 18.0, t);
      if (density > 0.002) {
        vec3 color = mix(uColor2, uColor, smoothstep(0.3, 0.7, n));
        // Thin wisps stay dim; only the thick parts glow.
        color *= 0.3 + 0.7 * density;
        float a = 1.0 - exp(-density * stride * 0.07);
        glow += through * color * a;
        through *= 1.0 - a;
      }
      t += stride;
      if (through < 0.04) break;
    }
    gl_FragColor = vec4(glow * uOpacity, 1.0);
    #include <colorspace_fragment>
  }
`;

const BRIGHTNESS = 0.5;

/**
 * The company nebula: one large cloud in the brand hue that the camera flies into.
 * It fades in as the camera approaches and is not drawn at all from far away.
 */
export function CompanyNebula({ palette, steps }: { palette: ScenePalette; steps: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  const parts = useMemo(() => {
    const geometry = new THREE.SphereGeometry(COMPANY_RADIUS * 1.02, 24, 16);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      defines: { STEPS: steps, OCTAVES: steps < 16 ? 2 : 3 },
      side: THREE.BackSide,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uCenter: { value: COMPANY_CENTER },
        uRadius: { value: COMPANY_RADIUS },
        uColor: { value: new THREE.Color(palette.accent) },
        // The brand hue, with a cooler shade of itself in the thin parts.
        uColor2: {
          value: new THREE.Color(palette.accent).lerp(
            new THREE.Color(palette.layers[1] ?? palette.accent),
            0.4,
          ),
        },
        uTime: { value: 0 },
        uOpacity: { value: 0 },
      },
    });
    return { geometry, material };
  }, [palette, steps]);
  useEffect(
    () => () => {
      parts.geometry.dispose();
      parts.material.dispose();
    },
    [parts],
  );

  useFrame((state) => {
    if (!mesh.current) return;
    const distance = state.camera.position.distanceTo(COMPANY_CENTER);
    const opacity = 1 - THREE.MathUtils.smoothstep(distance, 36, 50);
    mesh.current.visible = opacity > 0.01;
    const { uTime, uOpacity } = parts.material.uniforms;
    if (uTime) uTime.value = state.clock.elapsedTime;
    if (uOpacity) uOpacity.value = opacity * BRIGHTNESS;
  });

  return (
    <mesh
      ref={mesh}
      position={COMPANY_CENTER}
      geometry={parts.geometry}
      material={parts.material}
      frustumCulled={false}
      renderOrder={-2}
    />
  );
}
