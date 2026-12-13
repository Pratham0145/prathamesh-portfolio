import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { REFLECTED_LAYER } from "./sceneLayers";

/** A place the stage can stand: under the opening core or a project model. */
export interface StageAnchor {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  /** Color of the grid and the rim light there. */
  hue: string;
  /** How far below the object's centre the floor lies. */
  drop: number;
  /** How much of the object is in sight at a flight progress, 0 to 1. */
  shown: (progress: number) => number;
}

const FLOOR_RADIUS = 11;
const GRID_CELLS = 15;
const KEY = 110;
const RIM = 90;

const VERTEX = /* glsl */ `
  uniform mat4 textureMatrix;
  varying vec4 vUv;
  varying vec2 vPlane;
  void main() {
    vUv = textureMatrix * vec4(position, 1.0);
    vPlane = position.xy / ${FLOOR_RADIUS.toFixed(1)};
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
// A glossy floor: a fine grid in the stop's hue, a mirror image of the object above, and a fade to nothing with distance.
const FRAGMENT = /* glsl */ `
  uniform vec3 color;
  uniform sampler2D tDiffuse;
  uniform vec3 uHue;
  uniform float uShown;
  uniform float uMirror;
  uniform float uGrid;
  varying vec4 vUv;
  varying vec2 vPlane;
  void main() {
    float fade = 1.0 - smoothstep(0.12, 1.0, length(vPlane));
    fade *= fade;
    vec2 cell = vPlane * ${GRID_CELLS.toFixed(1)};
    vec2 width = fwidth(cell);
    vec2 away = abs(fract(cell - 0.5) - 0.5);
    vec2 line = 1.0 - smoothstep(width * 0.6, width * 1.8, away);
    float grid = max(line.x, line.y) * (1.0 - smoothstep(0.2, 0.6, max(width.x, width.y)));
    // A pool of light under the object, so its shadow has something to fall on.
    float pool = exp(-dot(vPlane, vPlane) * 36.0);
    vec3 lit = uHue * (0.007 + 0.05 * pool + uGrid * grid);
    if (uMirror > 0.0) lit += texture2DProj(tDiffuse, vUv).rgb * uMirror;
    gl_FragColor = vec4(lit * color, fade * uShown);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const floorUniforms = () => ({
  color: { value: new THREE.Color(1, 1, 1) },
  tDiffuse: { value: null as THREE.Texture | null },
  textureMatrix: { value: new THREE.Matrix4() },
  uHue: { value: new THREE.Color() },
  uShown: { value: 0 },
  uMirror: { value: 0 },
  uGrid: { value: 0.11 },
});

/**
 * What the objects stand on and are lit by: a glossy grid floor that fades out with distance, a key light, a rim light in
 * the stop's hue and a soft contact shadow. There is one of each; it stands under whichever object is in sight, and is moved
 * while nothing is. Phones, and any device whose frame rate has dropped, get a
 * fainter grid without the mirror image and the shadow.
 */
export function Stage({
  anchors,
  progress,
  scale,
  lite,
  ink,
}: {
  anchors: StageAnchor[];
  progress: RefObject<number>;
  scale: number;
  lite: boolean;
  ink: string;
}) {
  const camera = useThree((state) => state.camera);
  const group = useRef<THREE.Group>(null);
  const key = useRef<THREE.PointLight>(null);
  const rim = useRef<THREE.PointLight>(null);
  const at = useRef(-1);
  const shade = useRef<THREE.Group>(null);
  const [lit, setLit] = useState(false);
  const hues = useMemo(() => anchors.map((anchor) => new THREE.Color(anchor.hue)), [anchors]);

  const floor = useMemo(() => {
    const geometry = new THREE.CircleGeometry(FLOOR_RADIUS, 48);
    const shader = {
      name: "StageFloor",
      uniforms: floorUniforms(),
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
    };
    const mirror = lite
      ? null
      : new Reflector(geometry, {
          shader,
          color: 0xffffff,
          textureWidth: 512,
          textureHeight: 512,
          clipBias: 0.003,
        });
    const mesh = mirror ?? new THREE.Mesh(geometry, new THREE.ShaderMaterial(shader));
    const material = mesh.material as THREE.ShaderMaterial;
    material.transparent = true;
    material.depthWrite = false;
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    const strength = material.uniforms["uMirror"];
    if (strength) strength.value = mirror ? 0.13 : 0;
    const grid = material.uniforms["uGrid"];
    if (grid) grid.value = mirror ? 0.11 : 0.085;
    return { mesh, material, mirror };
  }, [lite]);
  useEffect(
    () => () => {
      floor.mesh.geometry.dispose();
      floor.material.dispose();
      floor.mirror?.dispose();
    },
    [floor],
  );
  // The floor's mirror view and the shadow pass draw only what is marked as reflected, never the stars or clouds.
  useLayoutEffect(() => {
    floor.mirror?.getReflectionCamera(camera).layers.set(REFLECTED_LAYER);
  }, [camera, floor]);
  useLayoutEffect(() => {
    shade.current?.traverse((object) => {
      if (object instanceof THREE.Camera) object.layers.set(REFLECTED_LAYER);
    });
  }, [lit]);
  useLayoutEffect(() => {
    for (const light of [key.current, rim.current]) light?.layers.enable(REFLECTED_LAYER);
  }, []);

  useFrame(() => {
    let best = -1;
    let shown = 0;
    anchors.forEach((anchor, i) => {
      const amount = anchor.shown(progress.current ?? 0);
      if (amount > shown) {
        shown = amount;
        best = i;
      }
    });
    const anchor = anchors[best];
    const on = shown > 0.001 && anchor !== undefined;
    if (on !== lit) setLit(on);
    floor.mesh.visible = on;
    if (key.current) key.current.intensity = KEY * shown;
    if (rim.current) rim.current.intensity = RIM * shown;
    const uniforms = floor.material.uniforms;
    if (uniforms["uShown"]) uniforms["uShown"].value = shown;
    if (!on || !group.current) return;
    if (at.current !== best) {
      at.current = best;
      group.current.position.copy(anchor.position);
      group.current.quaternion.copy(anchor.quaternion);
      floor.mesh.position.y = -anchor.drop * scale;
      if (shade.current) shade.current.position.y = 0.012 - anchor.drop * scale;
      const hue = hues[best];
      if (hue) {
        (uniforms["uHue"]?.value as THREE.Color | undefined)?.copy(hue);
        rim.current?.color.copy(hue);
      }
    }
  });
  // A new size moves the floor, so the stage is placed again.
  useEffect(() => {
    at.current = -1;
  }, [anchors, scale, floor]);

  return (
    <group ref={group}>
      <primitive object={floor.mesh} scale={scale} />
      <pointLight
        ref={key}
        color={ink}
        intensity={0}
        decay={2}
        position={[2.4 * scale, 3.4 * scale, 4 * scale]}
      />
      <pointLight
        ref={rim}
        intensity={0}
        decay={2}
        position={[-2.8 * scale, 1.6 * scale, -3.2 * scale]}
      />
      <group ref={shade}>
        {lit && !lite && (
          <ContactShadows
            scale={8 * scale}
            far={3.2 * scale}
            blur={2.2}
            opacity={0.85}
            resolution={256}
            renderOrder={2}
          />
        )}
      </group>
    </group>
  );
}
