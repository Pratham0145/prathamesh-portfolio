import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { coreMorph } from "@/lib/journey";
import { sceneBridge } from "@/lib/sceneBridge";
import { CoreParticles, type PointerPush } from "./CoreParticles";
import type { ScenePalette } from "./palette";

const CORE_RADIUS = 0.92;
/** Flight progress past which the opening object is out of sight and its simulation pauses. */
const OUT_OF_SIGHT = 0.14;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => {
  const t = clamp01(n);
  return t * t * (3 - 2 * t);
};

const GLOW_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    vPos = position;
    gl_Position = projectionMatrix * mv;
  }
`;
/** Dim body with slow moving bands and a bright fresnel rim. */
const GLOW_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  void main() {
    float facing = max(dot(normalize(vNormal), normalize(vView)), 0.0);
    float rim = pow(1.0 - facing, 2.2);
    float bands = 0.5 + 0.5 * sin(vPos.y * 7.0 + uTime * 1.3 + sin(vPos.x * 4.2 + uTime * 0.7) * 1.5);
    vec3 color = uColor * (0.14 + 0.2 * bands) + mix(uColor, vec3(1.0), 0.55) * rim * 1.5;
    gl_FragColor = vec4(color, uOpacity);
    #include <colorspace_fragment>
  }
`;
/** Soft halo drawn on the inside of a larger sphere: brightest behind the core, gone at its edge. */
const HALO_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float facing = abs(dot(normalize(vNormal), normalize(vView)));
    gl_FragColor = vec4(uColor, pow(facing, 3.0) * uOpacity);
    #include <colorspace_fragment>
  }
`;

const setUniform = (material: THREE.ShaderMaterial, name: string, value: number) => {
  const uniform = material.uniforms[name];
  if (uniform) uniform.value = value;
};

/**
 * The opening object: GPU particles that start as a scattered cloud and condense into a glowing core
 * as the first screen is scrolled. On desktop the particles move gently away from the mouse.
 */
export function HeroCore({
  count,
  palette,
  lite,
  progress,
}: {
  count: number;
  palette: ScenePalette;
  lite: boolean;
  progress: RefObject<number>;
}) {
  const group = useRef<THREE.Group>(null);
  const coreMesh = useRef<THREE.Mesh>(null);
  const elapsed = useRef(0);
  const morph = useRef(0);
  const cloudOpacity = useRef(0);
  const active = useRef(true);
  const ndc = useRef<{ x: number; y: number; inside: boolean }>({ x: 0, y: 0, inside: false });
  const pointer = useRef<PointerPush>({
    origin: new THREE.Vector3(),
    direction: new THREE.Vector3(0, 0, -1),
    strength: 0,
  });
  const scratch = useMemo(
    () => ({ ray: new THREE.Raycaster(), inverse: new THREE.Matrix4(), at: new THREE.Vector2() }),
    [],
  );

  // Cursor repulsion is for desktop pointers only; the canvas itself takes no pointer events.
  useEffect(() => {
    if (lite || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      ndc.current = {
        x: (event.clientX / window.innerWidth) * 2 - 1,
        y: -(event.clientY / window.innerHeight) * 2 + 1,
        inside: true,
      };
    };
    const leave = () => {
      ndc.current.inside = false;
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [lite]);

  const parts = useMemo(() => {
    const coreColor = new THREE.Color(palette.accent);
    const detail = lite ? 24 : 48;
    const sphere = new THREE.SphereGeometry(1, detail, detail);
    const core = new THREE.ShaderMaterial({
      vertexShader: GLOW_VERTEX,
      fragmentShader: GLOW_FRAGMENT,
      transparent: true,
      uniforms: { uColor: { value: coreColor }, uTime: { value: 0 }, uOpacity: { value: 0 } },
    });
    const halo = new THREE.ShaderMaterial({
      vertexShader: GLOW_VERTEX,
      fragmentShader: HALO_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: coreColor }, uOpacity: { value: 0 } },
    });
    return { sphere, core, halo, coreColor };
  }, [palette, lite]);

  useEffect(
    () => () => {
      [parts.sphere, parts.core, parts.halo].forEach((part) => part.dispose());
    },
    [parts],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    elapsed.current += dt;
    const time = elapsed.current;
    active.current = (progress.current ?? 0) < OUT_OF_SIGHT;
    // Scrolling the first screen drives the shape; the damping keeps fast scrolls fluid.
    morph.current +=
      (coreMorph(sceneBridge.heroScroll) - morph.current) * (1 - Math.exp(-3.5 * dt));
    const condensed = clamp01(morph.current);
    // No core while the particles are a cloud; it lights up as they land on it.
    const coreIn = smooth((time - 0.3) / 1.4) * smooth(condensed);
    cloudOpacity.current = smooth((time - 0.2) / 1.2);
    setUniform(parts.core, "uTime", time);
    setUniform(parts.core, "uOpacity", coreIn);
    setUniform(
      parts.halo,
      "uOpacity",
      (0.12 + 0.88 * coreIn) * (0.3 + 0.25 * condensed + 0.1 * Math.sin(time * 1.1)),
    );
    if (coreMesh.current) {
      coreMesh.current.visible = coreIn > 0.01;
      coreMesh.current.scale.setScalar(
        CORE_RADIUS * (0.6 + 0.4 * coreIn) * (1 + 0.025 * Math.sin(time * 1.1) + 0.05 * condensed),
      );
    }
    if (group.current) group.current.rotation.y += 0.09 * dt;

    // The pointer's ray, in this object's own space, for the particles to move away from.
    const push = pointer.current;
    const wantPush = ndc.current.inside && active.current ? 0.32 : 0;
    push.strength += (wantPush - push.strength) * (1 - Math.exp(-5 * dt));
    if (group.current && push.strength > 0.001) {
      scratch.ray.setFromCamera(scratch.at.set(ndc.current.x, ndc.current.y), state.camera);
      scratch.ray.ray.applyMatrix4(scratch.inverse.copy(group.current.matrixWorld).invert());
      push.origin.copy(scratch.ray.ray.origin);
      push.direction.copy(scratch.ray.ray.direction);
    }
  });

  return (
    <group ref={group} rotation={[0.18, 0, 0.08]}>
      <mesh ref={coreMesh} geometry={parts.sphere} material={parts.core} visible={false} />
      <mesh geometry={parts.sphere} material={parts.halo} scale={CORE_RADIUS * 1.9} />
      <CoreParticles
        count={count}
        ink={palette.ink}
        coreColor={parts.coreColor}
        radius={CORE_RADIUS}
        morph={morph}
        opacity={cloudOpacity}
        active={active}
        pointer={pointer}
      />
    </group>
  );
}
