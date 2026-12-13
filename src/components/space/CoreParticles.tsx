import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const SIM_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;
/** One step of the simulation: every particle chases a target that blends the cloud and the core, each at its own pace. */
const SIM_FRAGMENT = /* glsl */ `
  uniform sampler2D uPos;
  uniform sampler2D uCloud;
  uniform sampler2D uCore;
  uniform float uMorph;
  uniform float uTime;
  uniform float uDt;
  uniform vec3 uRayOrigin;
  uniform vec3 uRayDir;
  uniform float uPush;
  varying vec2 vUv;
  void main() {
    vec4 p = texture2D(uPos, vUv);
    float s = p.w;
    float k1 = smoothstep(s * 0.35, s * 0.35 + 0.65, clamp(uMorph, 0.0, 1.0));
    vec3 target = mix(texture2D(uCloud, vUv).xyz, texture2D(uCore, vUv).xyz, k1);
    vec3 flow = vec3(
      sin(p.y * 1.7 + uTime * 0.6 + s * 6.283),
      sin(p.z * 1.9 + uTime * 0.5 + s * 3.1),
      sin(p.x * 1.5 + uTime * 0.7 + s * 4.7)
    );
    target += flow * mix(0.6, 0.05, k1);
    target += cross(vec3(0.0, 1.0, 0.0), p.xyz) * 0.18 * k1;
    // The pointer's ray gently pushes nearby particles aside; they ease back once it moves on.
    vec3 rel = p.xyz - uRayOrigin;
    vec3 off = rel - uRayDir * dot(rel, uRayDir);
    float away = length(off);
    target += (off / max(away, 0.001)) * uPush * smoothstep(0.9, 0.0, away);
    float rate = mix(1.6, 4.5, fract(s * 7.31));
    gl_FragColor = vec4(p.xyz + (target - p.xyz) * (1.0 - exp(-uDt * rate)), s);
  }
`;
const POINT_VERTEX = /* glsl */ `
  attribute vec2 aRef;
  uniform sampler2D uPos;
  uniform float uMorph;
  uniform float uSize;
  uniform float uScale;
  uniform float uOpacity;
  uniform vec3 uInk;
  uniform vec3 uAccent;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 p = texture2D(uPos, aRef);
    float s = p.w;
    float k1 = clamp(uMorph, 0.0, 1.0);
    vec4 mv = modelViewMatrix * vec4(p.xyz, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(uSize * mix(1.3, 0.8, k1) * (0.6 + fract(s * 5.3) * 0.8) * uScale / max(0.5, -mv.z), 12.0);
    vColor = mix(uInk, uAccent, max(step(0.75, fract(s * 13.7)), k1 * 0.65));
    vAlpha = mix(0.4, 0.34, k1) * uOpacity;
  }
`;
const POINT_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(vColor, smoothstep(0.5, 0.05, d) * vAlpha);
    #include <colorspace_fragment>
  }
`;

const dataTexture = (data: Float32Array, side: number) => {
  const texture = new THREE.DataTexture(data, side, side, THREE.RGBAFormat, THREE.FloatType);
  texture.needsUpdate = true;
  return texture;
};

export interface CoreParticlesProps {
  /** Wanted particle count; rounded up to a square texture. */
  count: number;
  ink: string;
  coreColor: THREE.Color;
  /** Radius of the core the particles settle on. */
  radius: number;
  /** 0 = scattered cloud, 1 = condensed onto the core. */
  morph: RefObject<number>;
  opacity: RefObject<number>;
  /** False while the centerpiece is out of sight; the simulation pauses. */
  active: RefObject<boolean>;
  /** The pointer's ray in this object's own space and how hard it pushes (0 = off). */
  pointer: RefObject<PointerPush>;
}
export interface PointerPush {
  origin: THREE.Vector3;
  direction: THREE.Vector3;
  strength: number;
}

/**
 * GPU particles for the opening object. Positions live in a float texture that a fragment shader advances every
 * frame (two render targets, swapped each step), so tens of thousands of particles cost nothing on the CPU.
 */
export function CoreParticles({
  count,
  ink,
  coreColor,
  radius,
  morph,
  opacity,
  active,
  pointer,
}: CoreParticlesProps) {
  const gl = useThree((state) => state.gl);
  const supported = useMemo(
    () =>
      gl.extensions.has("EXT_color_buffer_half_float") ||
      gl.extensions.has("EXT_color_buffer_float"),
    [gl],
  );
  const step = useRef(0);
  const elapsed = useRef(0);

  const parts = useMemo(() => {
    if (!supported) return null;
    const side = Math.max(2, Math.ceil(Math.sqrt(count)));
    const total = side * side;
    const cloud = new Float32Array(total * 4);
    const core = new Float32Array(total * 4);
    const refs = new Float32Array(total * 2);
    const point = new THREE.Vector3();
    for (let i = 0; i < total; i += 1) {
      const seed = Math.random();
      point.randomDirection().multiplyScalar(2.4 + Math.random() * 6.6);
      cloud.set([point.x * 1.5, point.y * 0.85, point.z * 0.6 - 2, seed], i * 4);
      point.randomDirection().multiplyScalar(radius * (1.03 + Math.random() ** 2 * 0.35));
      core.set([point.x, point.y, point.z, seed], i * 4);
      refs.set([((i % side) + 0.5) / side, (Math.floor(i / side) + 0.5) / side], i * 2);
    }
    const textures = {
      cloud: dataTexture(cloud, side),
      core: dataTexture(core, side),
    };
    const target = () =>
      new THREE.WebGLRenderTarget(side, side, {
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
        depthBuffer: false,
      });
    const targets = [target(), target()] as const;
    const simMaterial = new THREE.ShaderMaterial({
      vertexShader: SIM_VERTEX,
      fragmentShader: SIM_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uPos: { value: textures.cloud },
        uCloud: { value: textures.cloud },
        uCore: { value: textures.core },
        uMorph: { value: 0 },
        uTime: { value: 0 },
        uDt: { value: 0 },
        uRayOrigin: { value: new THREE.Vector3() },
        uRayDir: { value: new THREE.Vector3(0, 0, -1) },
        uPush: { value: 0 },
      },
    });
    const quad = new THREE.PlaneGeometry(2, 2);
    const simScene = new THREE.Scene();
    simScene.add(new THREE.Mesh(quad, simMaterial));
    const simCamera = new THREE.Camera();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(total * 3), 3));
    geometry.setAttribute("aRef", new THREE.BufferAttribute(refs, 2));
    const material = new THREE.ShaderMaterial({
      vertexShader: POINT_VERTEX,
      fragmentShader: POINT_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPos: { value: textures.cloud },
        uMorph: { value: 0 },
        uSize: { value: 0.045 },
        uScale: { value: 400 },
        uOpacity: { value: 0 },
        uInk: { value: new THREE.Color(ink) },
        uAccent: { value: coreColor },
      },
    });
    return { textures, targets, simMaterial, quad, simScene, simCamera, geometry, material };
  }, [supported, count, ink, coreColor, radius]);

  useEffect(() => {
    step.current = 0;
    return () => {
      if (!parts) return;
      Object.values(parts.textures).forEach((texture) => texture.dispose());
      parts.targets.forEach((target) => target.dispose());
      [parts.simMaterial, parts.quad, parts.geometry, parts.material].forEach((part) =>
        part.dispose(),
      );
    };
  }, [parts]);

  useFrame((state, delta) => {
    if (!parts || !active.current) return;
    const dt = Math.min(delta, 0.05);
    elapsed.current += dt;
    const read = parts.targets[step.current % 2];
    const write = parts.targets[(step.current + 1) % 2];
    if (!read || !write) return;
    const sim = parts.simMaterial.uniforms;
    const draw = parts.material.uniforms;
    const set = (uniforms: typeof sim, name: string, value: unknown) => {
      const uniform = uniforms[name];
      if (uniform) uniform.value = value;
    };
    // The very first step reads the scattered cloud, then the two targets take turns.
    set(sim, "uPos", step.current === 0 ? parts.textures.cloud : read.texture);
    set(sim, "uMorph", morph.current ?? 0);
    set(sim, "uTime", elapsed.current);
    set(sim, "uDt", dt);
    set(sim, "uRayOrigin", pointer.current.origin);
    set(sim, "uRayDir", pointer.current.direction);
    set(sim, "uPush", pointer.current.strength);
    const previous = state.gl.getRenderTarget();
    state.gl.setRenderTarget(write);
    state.gl.render(parts.simScene, parts.simCamera);
    state.gl.setRenderTarget(previous);
    step.current += 1;
    set(draw, "uPos", write.texture);
    set(draw, "uMorph", morph.current ?? 0);
    set(draw, "uOpacity", opacity.current ?? 0);
    set(draw, "uScale", state.size.height * state.viewport.dpr * 0.5);
  });

  if (!parts) return null;
  return <points geometry={parts.geometry} material={parts.material} frustumCulled={false} />;
}
