import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { LOGO_GROUPS, SKILLS } from "@/lib/skills";
import { hasRealLogo, toolLogo } from "@/lib/toolLogo";
import { CONSTELLATION, SKILL_LAYERS, layoutConstellation, layoutSkills } from "@/lib/skillField";
import { FLIGHT_STOPS, SKILLS_AT, SKILLS_STOP } from "@/lib/journey";
import { sceneBridge } from "@/lib/sceneBridge";
import { cameraCurve, stopFrame } from "./journeyPath";
import type { ScenePalette } from "./palette";

const VERTEX = /* glsl */ `
  attribute vec3 aPos;
  attribute vec3 aColor;
  attribute vec4 aLook; // atlas cell, world size, opacity, phase
  attribute float aIndex;
  attribute float aFar; // distance beyond which it is out of sight
  uniform float uTime;
  uniform float uHover;
  uniform vec2 uGrid;
  uniform float uGutter; // share of a cell left empty on each side
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float hover = 1.0 - step(0.5, abs(aIndex - uHover));
    vec4 mv = viewMatrix * vec4(aPos, 1.0);
    // Always faces the camera, with a slow rocking turn.
    // The constellation's logos (the near ones) stay almost upright, so their names sit under them.
    float angle = sin(uTime * 0.15 + aLook.w * 6.283) * mix(0.08, 0.4, step(40.0, aFar)) * (1.0 - hover);
    float c = cos(angle);
    float s = sin(angle);
    vec2 corner = vec2(position.x * c - position.y * s, position.x * s + position.y * c);
    mv.xy += corner * aLook.y * (1.0 + 0.4 * hover);
    gl_Position = projectionMatrix * mv;
    float column = mod(aLook.x, uGrid.x);
    float row = floor(aLook.x / uGrid.x);
    vec2 inCell = uGutter + uv * (1.0 - 2.0 * uGutter);
    vUv = vec2((column + inCell.x) / uGrid.x, 1.0 - (row + 1.0 - inCell.y) / uGrid.y);
    float distance = -mv.z;
    float seen = smoothstep(1.5, 4.0, distance) * (1.0 - smoothstep(aFar * 0.62, aFar, distance));
    vAlpha = mix(aLook.z, 1.0, hover) * seen;
    vColor = mix(aColor, vec3(1.0), hover * 0.4);
  }
`;
const FRAGMENT = /* glsl */ `
  uniform sampler2D uAtlas;
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float shape = texture2D(uAtlas, vUv).r;
    gl_FragColor = vec4(vColor, shape * vAlpha);
    #include <colorspace_fragment>
  }
`;

const COLUMNS = 8;
/** Atlas cell size in pixels, and the empty pixels kept on each side of a cell so smaller mipmaps do not bleed. */
export const ATLAS_CELL = { full: 256, lite: 128 } as const;
const GUTTER = 6;

/**
 * All logos drawn once, white on black, into one single-channel texture: a grid of cells with a gutter between them.
 * Simple Icons and custom icons are paths; logo files are drawn as images at the same cell resolution, reduced to
 * their shape (files on a white base lose the white). Files arrive a moment later and update the texture.
 */
function logoAtlas(names: string[], cell: number, anisotropy: number) {
  const rows = Math.max(1, Math.ceil(names.length / COLUMNS));
  const canvas = document.createElement("canvas");
  canvas.width = COLUMNS * cell;
  canvas.height = rows * cell;
  const context = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.format = THREE.RedFormat;
  texture.colorSpace = THREE.NoColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = anisotropy;
  const state = { live: true };
  if (context) {
    context.fillStyle = "#000";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#fff";
    const inner = cell - GUTTER * 2;
    const pad = inner * 0.12;
    const box = Math.round(inner - pad * 2);
    names.forEach((name, i) => {
      const logo = toolLogo(name);
      const x = (i % COLUMNS) * cell + GUTTER + pad;
      const y = Math.floor(i / COLUMNS) * cell + GUTTER + pad;
      if (logo.kind === "path") {
        context.setTransform(box / 24, 0, 0, box / 24, x, y);
        context.fill(new Path2D(logo.path), logo.evenodd ? "evenodd" : "nonzero");
        return;
      }
      if (logo.kind !== "file") return;
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        if (!state.live) return;
        const shape = logoShape(image, box, logo.whiteBase);
        if (!shape) return;
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.drawImage(shape, x, y);
        texture.needsUpdate = true;
      };
      image.src = logo.src;
    });
    context.setTransform(1, 0, 0, 1, 0, 0);
  }
  return { texture, rows, gutter: GUTTER / cell, state };
}

/** A logo file as a white shape, `box` pixels square: its opacity, or for a file on a white base how far each pixel is from white. */
function logoShape(image: HTMLImageElement, box: number, whiteBase: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = box;
  canvas.height = box;
  const context = canvas.getContext("2d", { willReadFrequently: whiteBase });
  if (!context) return null;
  const ratio = (image.naturalWidth || 1) / (image.naturalHeight || 1);
  const width = ratio >= 1 ? box : box * ratio;
  const height = ratio >= 1 ? box / ratio : box;
  context.drawImage(image, (box - width) / 2, (box - height) / 2, width, height);
  if (whiteBase) {
    const pixels = context.getImageData(0, 0, box, box);
    const data = pixels.data;
    for (let p = 0; p < data.length; p += 4) {
      const lightest = Math.min(data[p] ?? 0, data[p + 1] ?? 0, data[p + 2] ?? 0) / 255;
      const alpha = (data[p + 3] ?? 0) * Math.min(1, (1 - lightest) * 1.6);
      data[p] = 255;
      data[p + 1] = 255;
      data[p + 2] = 255;
      data[p + 3] = alpha;
    }
    context.putImageData(pixels, 0, 0);
  } else {
    context.globalCompositeOperation = "source-in";
    context.fillStyle = "#fff";
    context.fillRect(0, 0, box, box);
  }
  return canvas;
}

interface Logo {
  name: string;
  home: THREE.Vector3;
  size: number;
  opacity: number;
  /** How far it drifts from home. */
  swing: number;
  phase: number;
  hue: number | null;
  /** Distance beyond which it is out of sight. */
  far: number;
  /** True for a constellation logo: it gets its name under it on desktop. */
  named: boolean;
}

/** Distance from the constellation at which its names are fully shown, and at which they are gone. */
const NAMES_NEAR = 13;
const NAMES_FAR = 22;

/**
 * The skills as floating logos: instanced quads that face the camera. Some drift between the stops in three depth
 * layers; the rest gather at the skills stop as a constellation, one cluster per category, each with its category
 * name and, on desktop, each logo's name under it (DOM labels the scene moves into place). All are tinted by category, and on desktop the logo under the pointer
 * brightens and a DOM label names it.
 */
export function SkillField({
  lite,
  palette,
  aspect,
}: {
  lite: boolean;
  palette: ScenePalette;
  aspect: number;
}) {
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const hovered = useRef(-1);
  const namesShown = useRef(false);
  const point = useMemo(() => new THREE.Vector3(), []);
  // The constellation is laid out for the screen shape; tiny resizes do not rebuild it.
  const shape = Math.round(aspect * 10) / 10;
  // Share of the view's height the stop's heading takes, so the logos start below it.
  const viewHeight = useThree((state) => state.size.height);
  const reserve =
    Math.round(Math.min(0.34, Math.max(0.1, 185 / Math.max(1, viewHeight))) * 25) / 25;
  // Sharper logos at a slant; phones use less to keep the frame rate.
  const anisotropy = useThree((state) =>
    Math.min(lite ? 4 : 8, state.gl.capabilities.getMaxAnisotropy()),
  );

  const parts = useMemo(() => {
    // Only skills with a real logo float here; the rest are in the list and the "View all skills" panel.
    const names = SKILLS.filter(hasRealLogo);
    const { texture, rows, gutter, state } = logoAtlas(
      names,
      lite ? ATLAS_CELL.lite : ATLAS_CELL.full,
      anisotropy,
    );
    // The legs either side of the skills stop stay clear of drifting logos, so the clusters read as groups.
    const leg = 1 / (FLIGHT_STOPS.length - 1);
    const drifting = layoutSkills(names, lite).filter(
      (star) => star.t < SKILLS_AT - leg * 1.2 || star.t > SKILLS_AT + leg * 2,
    );
    const logos: Logo[] = drifting.map((star) => {
      const depth = SKILL_LAYERS[star.layer] ?? SKILL_LAYERS[0];
      return {
        name: star.name,
        home: cameraCurve.getPoint(star.t).add(new THREE.Vector3(...star.offset)),
        size: depth.size,
        opacity: depth.opacity,
        swing: depth.drift * 1.4,
        phase: star.phase,
        hue: star.hue,
        far: 62,
        named: false,
      };
    });
    const frame = stopFrame(SKILLS_STOP);
    const place = (x: number, y: number, ahead: number) =>
      frame.eye
        .clone()
        .addScaledVector(frame.right, x)
        .addScaledVector(frame.up, y)
        .addScaledVector(frame.forward, CONSTELLATION.distance + ahead);
    const constellation = layoutConstellation(
      LOGO_GROUPS.map((group) => group.items),
      lite,
      shape,
      reserve,
    );
    for (const star of constellation.stars) {
      logos.push({
        name: star.name,
        home: place(...star.offset),
        size: star.size,
        opacity: 0.95,
        swing: star.size * 0.07,
        phase: star.phase,
        hue: star.hue,
        // Out of sight from the stop before, so the last project's model is alone on screen.
        far: 30,
        named: !lite,
      });
    }
    const labels = constellation.clusters.map((cluster) => place(...cluster.label, 0));
    const centre = place(0, 0, 0);
    const count = logos.length;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const looks = new Float32Array(count * 4);
    const indices = new Float32Array(count);
    const fars = new Float32Array(count);
    const ink = new THREE.Color(palette.ink);
    const color = new THREE.Color();
    logos.forEach((logo, i) => {
      const hue = logo.hue === null ? undefined : palette.skills[logo.hue];
      color.copy(ink);
      if (hue) color.lerp(new THREE.Color(hue), 0.8);
      colors.set([color.r, color.g, color.b], i * 3);
      looks.set([names.indexOf(logo.name), logo.size, logo.opacity, logo.phase], i * 4);
      indices[i] = i;
      fars[i] = logo.far;
    });
    const geometry = new THREE.InstancedBufferGeometry();
    const plane = new THREE.PlaneGeometry(1, 1);
    geometry.index = plane.index;
    geometry.setAttribute("position", plane.getAttribute("position"));
    geometry.setAttribute("uv", plane.getAttribute("uv"));
    const spots = new THREE.InstancedBufferAttribute(positions, 3);
    spots.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("aPos", spots);
    geometry.setAttribute("aColor", new THREE.InstancedBufferAttribute(colors, 3));
    geometry.setAttribute("aLook", new THREE.InstancedBufferAttribute(looks, 4));
    geometry.setAttribute("aIndex", new THREE.InstancedBufferAttribute(indices, 1));
    geometry.setAttribute("aFar", new THREE.InstancedBufferAttribute(fars, 1));
    geometry.instanceCount = count;
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uAtlas: { value: texture },
        uGrid: { value: new THREE.Vector2(COLUMNS, rows) },
        uGutter: { value: gutter },
        uTime: { value: 0 },
        uHover: { value: -1 },
      },
    });
    return { logos, labels, centre, place: spots, geometry, material, texture, plane, state };
  }, [lite, palette, shape, reserve, anisotropy]);
  useEffect(
    () => () => {
      parts.state.live = false;
      parts.geometry.dispose();
      parts.plane.dispose();
      parts.material.dispose();
      parts.texture.dispose();
    },
    [parts],
  );

  // Names on hover are for a mouse on the full scene only.
  useEffect(() => {
    if (lite || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const move = (event: PointerEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY };
    };
    const leave = () => {
      pointer.current = null;
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [lite]);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const { logos, labels, centre, place } = parts;
    const { width, height } = state.size;
    const camera = state.camera as THREE.PerspectiveCamera;
    // Pixels one world unit covers at distance 1.
    const zoom = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const mouse = pointer.current;
    let best = -1;
    let bestGap = Infinity;
    let tipX = 0;
    let tipY = 0;
    // Logo names show only while the camera is at the constellation.
    const named =
      1 - THREE.MathUtils.smoothstep(centre.distanceTo(camera.position), NAMES_NEAR, NAMES_FAR);
    const naming = named > 0 || namesShown.current;
    namesShown.current = named > 0;
    logos.forEach((logo, i) => {
      const base = logo.home;
      const turn = logo.phase * Math.PI * 2;
      point.set(
        base.x + Math.sin(time * 0.11 + turn) * logo.swing,
        base.y + Math.sin(time * 0.08 + turn * 1.7) * logo.swing * 0.7,
        base.z + Math.cos(time * 0.09 + turn * 0.6) * logo.swing,
      );
      place.setXYZ(i, point.x, point.y, point.z);
      const name = logo.named && naming ? sceneBridge.skillNames.get(logo.name) : undefined;
      if (!mouse && !name) return;
      const distance = point.distanceTo(camera.position);
      point.project(camera);
      const inView = distance >= 2 && distance <= 45 && point.z > -1 && point.z < 1;
      if (name) name.style.opacity = String(inView ? named : 0);
      if (!inView) return;
      const x = ((point.x + 1) / 2) * width;
      const y = ((1 - point.y) / 2) * height;
      if (name) {
        const below = (logo.size * 0.4 * zoom) / distance + 2;
        name.style.transform = `translate3d(${x}px, ${y + below}px, 0) translate(-50%, 0)`;
      }
      if (!mouse) return;
      const reach = Math.max(16, (logo.size * 0.6 * zoom) / distance);
      const gap = Math.hypot(x - mouse.x, y - mouse.y);
      if (gap < reach && gap < bestGap) {
        best = i;
        bestGap = gap;
        tipX = x;
        tipY = y - reach - 8;
      }
    });
    // Each category name follows its cluster, and shows only while the camera is close to it.
    labels.forEach((spot, i) => {
      const label = sceneBridge.skillLabels[i];
      if (!label) return;
      const near =
        1 - THREE.MathUtils.smoothstep(spot.distanceTo(camera.position), NAMES_NEAR, NAMES_FAR);
      point.copy(spot).project(camera);
      const seen = point.z > -1 && point.z < 1 ? near : 0;
      label.style.opacity = String(seen);
      if (seen > 0) {
        const x = ((point.x + 1) / 2) * width;
        const y = ((1 - point.y) / 2) * height;
        label.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      }
    });
    place.needsUpdate = true;
    const { uTime, uHover } = parts.material.uniforms;
    if (uTime) uTime.value = time;
    if (uHover) uHover.value = best;
    const tip = sceneBridge.skillTip;
    if (!tip) return;
    if (best !== hovered.current) {
      hovered.current = best;
      tip.style.opacity = best < 0 ? "0" : "1";
      const name = logos[best]?.name;
      if (name) tip.textContent = name;
    }
    if (best >= 0)
      tip.style.transform = `translate3d(${tipX}px, ${tipY}px, 0) translate(-50%, -100%)`;
  });

  return <mesh geometry={parts.geometry} material={parts.material} frustumCulled={false} />;
}
