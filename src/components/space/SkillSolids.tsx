import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { LOGO_GROUPS, SKILLS } from "@/lib/skills";
import { toolLogo, hasRealLogo } from "@/lib/toolLogo";
import { CONSTELLATION, SKILL_LAYERS, layoutConstellation, layoutSkills } from "@/lib/skillField";
import { FLIGHT_STOPS, SKILLS_AT, SKILLS_STOP } from "@/lib/journey";
import { sceneBridge } from "@/lib/sceneBridge";
import { fileLogoPieces, pathLogoPieces, type LogoPiece } from "@/lib/logoGeometry";
import { inspect, type Pick } from "@/lib/inspect";
import { cameraCurve, stopFrame } from "./journeyPath";
import type { ScenePalette } from "./palette";

/** Distance from the constellation at which its names are fully shown, and at which they are gone. */
const NAMES_NEAR = 13;
const NAMES_FAR = 22;

interface Logo {
  id: string;
  name: string;
  home: THREE.Vector3;
  size: number;
  /** How far it drifts from home. */
  swing: number;
  phase: number;
  hue: number | null;
  /** Distance beyond which it is out of sight. */
  far: number;
  /** True for a constellation logo: it faces the camera, and gets its name under it. */
  named: boolean;
}

/** One logo in the scene: anchor (place) > spin (idle motion) > pivot (the user's turn) > the solid pieces. */
interface Solid {
  anchor: THREE.Group;
  spin: THREE.Group;
  pivot: THREE.Group;
  materials: THREE.MeshPhysicalMaterial[];
  glow: number;
}

const geometryCache = new Map<string, LogoPiece[]>();
function piecesFor(name: string): LogoPiece[] | null {
  const cached = geometryCache.get(name);
  if (cached) return cached;
  const logo = toolLogo(name);
  if (logo.kind !== "path") return null;
  const pieces = pathLogoPieces(logo.path, logo.evenodd);
  geometryCache.set(name, pieces);
  return pieces;
}

function addPieces(solid: Solid, pieces: LogoPiece[], tint: THREE.Color) {
  const white = new THREE.Color("#ffffff");
  for (const piece of pieces) {
    const material = new THREE.MeshPhysicalMaterial({
      color: tint.clone().lerp(white, Math.min(0.5, piece.layer * 0.14)),
      metalness: 0.62,
      roughness: 0.28,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      emissive: tint,
      emissiveIntensity: 0.14,
      transparent: true,
    });
    const mesh = new THREE.Mesh(piece.geometry, material);
    // Only the hit area takes clicks: the detailed mesh would be slow to test.
    mesh.raycast = () => {};
    solid.pivot.add(mesh);
    solid.materials.push(material);
  }
}

/**
 * The skills as real 3D logos: each logo's outline is extruded into a beveled solid, lit with metal-and-clearcoat
 * materials, and floats in space. Logos between the stops tumble slowly; those in the constellation at the skills
 * stop face the camera with a gentle sway, and have their names under them. The pointer lifts the logo under it,
 * and a click opens inspect mode: the camera flies to it and a drag turns it. (Phones keep the flat sprites in SkillField.)
 */
export function SkillSolids({
  palette,
  aspect,
}: {
  lite?: boolean;
  palette: ScenePalette;
  aspect: number;
}) {
  const shape = Math.round(aspect * 10) / 10;
  const viewHeight = useThree((state) => state.size.height);
  const reserve =
    Math.round(Math.min(0.34, Math.max(0.1, 185 / Math.max(1, viewHeight))) * 25) / 25;

  const parts = useMemo(() => {
    const names = SKILLS.filter(hasRealLogo);
    const leg = 1 / (FLIGHT_STOPS.length - 1);
    const drifting = layoutSkills(names, false).filter(
      (star) => star.t < SKILLS_AT - leg * 1.2 || star.t > SKILLS_AT + leg * 2,
    );
    const logos: Logo[] = drifting.map((star, i) => {
      const depth = SKILL_LAYERS[star.layer] ?? SKILL_LAYERS[0];
      return {
        id: `skill:drift:${i}`,
        name: star.name,
        home: cameraCurve.getPoint(star.t).add(new THREE.Vector3(...star.offset)),
        size: depth.size,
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
      false,
      shape,
      reserve,
    );
    constellation.stars.forEach((star, i) => {
      logos.push({
        id: `skill:stop:${i}`,
        name: star.name,
        home: place(...star.offset),
        size: star.size,
        swing: star.size * 0.07,
        phase: star.phase,
        hue: star.hue,
        far: 30,
        named: true,
      });
    });
    const labels = constellation.clusters.map((cluster) => place(...cluster.label, 0));
    const centre = place(0, 0, 0);
    // At the stop the camera looks along `forward`: a logo's front (+z) must point back at it.
    const faceStop = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(frame.right, frame.up, frame.forward.clone().negate()),
    );

    const root = new THREE.Group();
    const ink = new THREE.Color(palette.ink);
    const hitArea = new THREE.SphereGeometry(0.62, 10, 8);
    const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });
    const solids: Solid[] = [];
    const picks: THREE.Object3D[] = [];
    logos.forEach((logo) => {
      const anchor = new THREE.Group();
      const spin = new THREE.Group();
      const pivot = new THREE.Group();
      spin.add(pivot);
      anchor.add(spin);
      anchor.visible = false;
      if (logo.named) anchor.quaternion.copy(faceStop);
      const hit = new THREE.Mesh(hitArea, hitMaterial);
      hit.userData.proxy = true;
      anchor.add(hit);
      const solid: Solid = { anchor, spin, pivot, materials: [], glow: 0 };
      const hue = logo.hue === null ? undefined : palette.skills[logo.hue];
      const tint = ink.clone();
      if (hue) tint.lerp(new THREE.Color(hue), 0.8);
      const pieces = piecesFor(logo.name);
      if (pieces) addPieces(solid, pieces, tint);
      const pick: Pick = { id: logo.id, title: logo.name, pivot, frame: anchor };
      anchor.userData.pick = pick;
      anchor.userData.tint = tint;
      picks.push(anchor);
      solids.push(solid);
      root.add(anchor);
    });
    return { logos, solids, picks, labels, centre, root, faceStop, hitArea, hitMaterial };
  }, [palette, shape, reserve]);

  // Logo files (Matplotlib, Langfuse) arrive a moment later and are added to every logo of that name.
  useEffect(() => {
    let live = true;
    const wanted = new Set(parts.logos.map((logo) => logo.name));
    wanted.forEach((name) => {
      const logo = toolLogo(name);
      if (logo.kind !== "file") return;
      fileLogoPieces(logo.src)
        .then((pieces) => {
          if (!live || !pieces.length) return;
          parts.logos.forEach((entry, i) => {
            const solid = parts.solids[i];
            const tint = parts.picks[i]?.userData.tint as THREE.Color | undefined;
            if (entry.name === name && solid && tint) addPieces(solid, pieces, tint);
          });
        })
        .catch(() => {});
    });
    return () => {
      live = false;
    };
  }, [parts]);

  useEffect(() => {
    parts.picks.forEach((anchor) => inspect.pickables.add(anchor));
    return () => {
      parts.picks.forEach((anchor) => inspect.pickables.delete(anchor));
      parts.solids.forEach((solid) => solid.materials.forEach((material) => material.dispose()));
      parts.hitArea.dispose();
      parts.hitMaterial.dispose();
    };
  }, [parts]);

  const point = useMemo(() => new THREE.Vector3(), []);
  const screen = useMemo(() => new THREE.Vector3(), []);
  const wanted = useMemo(() => new THREE.Quaternion(), []);
  const tumble = useMemo(() => new THREE.Euler(), []);
  const facing = useMemo(() => new THREE.Matrix4(), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const names = useMemo(() => ({ shown: false, hovered: -1 }), []);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    const { logos, solids, labels, centre } = parts;
    const { width, height } = state.size;
    const camera = state.camera as THREE.PerspectiveCamera;
    const zoom = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const inspecting = inspect.target?.id ?? inspect.last?.id ?? null;
    const nameFade =
      1 - THREE.MathUtils.smoothstep(centre.distanceTo(camera.position), NAMES_NEAR, NAMES_FAR);
    const naming = nameFade > 0 || names.shown;
    names.shown = nameFade > 0;
    let hovered = -1;

    logos.forEach((logo, i) => {
      const solid = solids[i];
      if (!solid) return;
      const base = logo.home;
      const turn = logo.phase * Math.PI * 2;
      const mine = logo.id === inspecting;
      // The one being inspected holds still; the rest drift as ever.
      const hold = mine ? 1 - Math.min(1, inspect.blend * 1.2) : 1;
      point.set(
        base.x + Math.sin(time * 0.11 + turn) * logo.swing * hold,
        base.y + Math.sin(time * 0.08 + turn * 1.7) * logo.swing * 0.7 * hold,
        base.z + Math.cos(time * 0.09 + turn * 0.6) * logo.swing * hold,
      );
      if (mine) solid.anchor.position.lerp(point, 0.2);
      else solid.anchor.position.copy(point);

      const distance = point.distanceTo(camera.position);
      const seen = mine
        ? 1
        : THREE.MathUtils.smoothstep(distance, 1.5, 4) *
          (1 - THREE.MathUtils.smoothstep(distance, logo.far * 0.62, logo.far));
      const drawn = seen > 0.02;
      solid.anchor.visible = drawn;
      if (!drawn) return;

      // Idle motion: a sway for the constellation, a slow tumble for the rest; faces the camera while inspected.
      if (mine && inspect.target) {
        facing.lookAt(camera.position, solid.anchor.position, up);
        wanted.setFromRotationMatrix(facing);
        if (logo.named) wanted.premultiply(parts.faceStop.clone().invert());
      } else if (logo.named) {
        tumble.set(
          Math.sin(time * 0.3 + turn) * 0.14,
          Math.sin(time * 0.4 + turn * 1.3) * 0.5,
          Math.sin(time * 0.22 + turn * 0.7) * 0.06,
        );
        wanted.setFromEuler(tumble);
      } else {
        tumble.set(time * (0.1 + logo.phase * 0.12), time * (0.14 + logo.phase * 0.1), turn);
        wanted.setFromEuler(tumble);
      }
      solid.spin.quaternion.slerp(wanted, 1 - Math.exp(-5 * dt));

      const lifted = inspect.hoverId === logo.id ? 1 : 0;
      solid.glow += (lifted - solid.glow) * (1 - Math.exp(-9 * dt));
      solid.anchor.scale.setScalar(logo.size * (1 + 0.16 * solid.glow));
      for (const material of solid.materials) {
        material.opacity = seen;
        material.emissiveIntensity = 0.14 + 0.75 * solid.glow;
      }
      if (lifted) hovered = i;

      const name = logo.named && naming ? sceneBridge.skillNames.get(logo.name) : undefined;
      if (name) {
        screen.copy(point).project(camera);
        const inView = distance >= 2 && distance <= 45 && screen.z > -1 && screen.z < 1;
        name.style.opacity = String(inView && !inspecting ? nameFade : 0);
        if (inView) {
          const x = ((screen.x + 1) / 2) * width;
          const y = ((1 - screen.y) / 2) * height;
          const below = (logo.size * 0.4 * zoom) / distance + 2;
          name.style.transform = `translate3d(${x}px, ${y + below}px, 0) translate(-50%, 0)`;
        }
      }
    });

    // Each category name follows its cluster, and shows only while the camera is close to it.
    labels.forEach((spot, i) => {
      const label = sceneBridge.skillLabels[i];
      if (!label) return;
      const near =
        1 - THREE.MathUtils.smoothstep(spot.distanceTo(camera.position), NAMES_NEAR, NAMES_FAR);
      screen.copy(spot).project(camera);
      const seen = screen.z > -1 && screen.z < 1 && !inspecting ? near : 0;
      label.style.opacity = String(seen);
      if (seen > 0) {
        const x = ((screen.x + 1) / 2) * width;
        const y = ((1 - screen.y) / 2) * height;
        label.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      }
    });

    // The pointer's tooltip: the name of the logo under it.
    const tip = sceneBridge.skillTip;
    if (!tip) return;
    if (hovered !== names.hovered) {
      names.hovered = hovered;
      tip.style.opacity = hovered < 0 || inspecting ? "0" : "1";
      const label = logos[hovered]?.name;
      if (label) tip.textContent = label;
    }
    if (hovered >= 0 && !inspecting) {
      const logo = logos[hovered];
      const solid = solids[hovered];
      if (logo && solid) {
        screen.copy(solid.anchor.position).project(camera);
        const d = solid.anchor.position.distanceTo(camera.position);
        const reach = Math.max(16, (logo.size * 0.6 * zoom) / d);
        const x = ((screen.x + 1) / 2) * width;
        const y = ((1 - screen.y) / 2) * height - reach - 8;
        tip.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`;
      }
    }
  });

  return <primitive object={parts.root} />;
}
