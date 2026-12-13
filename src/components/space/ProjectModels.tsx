import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { stopNear, stopShown, type StopSpot } from "@/lib/projectStops";
import { stopPlace } from "./journeyPath";
import { layerPalette, type ScenePalette } from "./palette";
import { projectModels, type StopState } from "./models";
import { Reflected } from "./Reflected";

function StopModel({
  spot,
  progress,
  palette,
  aspect,
  lite,
}: {
  spot: StopSpot;
  progress: RefObject<number>;
  palette: ScenePalette;
  aspect: number;
  lite: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const state = useRef<StopState>({ near: 0, shown: false });
  const place = useMemo(() => stopPlace(spot.stop, aspect), [spot.stop, aspect]);
  const own = useMemo(() => layerPalette(palette, spot.hue), [palette, spot.hue]);
  useFrame((_, delta) => {
    const shown = stopShown(progress.current ?? 0, spot.at);
    state.current.shown = shown > 0.001;
    const close = stopNear(progress.current ?? 0, spot.at);
    state.current.near += (close - state.current.near) * (1 - Math.exp(-3 * Math.min(delta, 0.05)));
    if (!group.current) return;
    group.current.visible = state.current.shown;
    group.current.scale.setScalar(place.scale * shown);
  });
  const Model = projectModels[spot.scene];
  // The stops carry their project (ProjectStop); its name is shown while the model is inspected.
  const project = (spot as { project?: { title?: string; subtitle?: string } }).project;
  return (
    <group ref={group} position={place.position} quaternion={place.quaternion} visible={false}>
      <Reflected>
        <Model
          palette={own}
          stop={state}
          lite={lite}
          title={project?.title}
          subtitle={project?.subtitle}
        />
      </Reflected>
    </group>
  );
}

/** One model per project stop, floating beside the path where the camera pauses, in that stop's hue. */
export function ProjectModels({
  spots,
  progress,
  palette,
  aspect,
  lite,
}: {
  spots: StopSpot[];
  progress: RefObject<number>;
  palette: ScenePalette;
  aspect: number;
  lite: boolean;
}) {
  return (
    <>
      {spots.map((spot) => (
        <StopModel
          key={spot.stop}
          spot={spot}
          progress={progress}
          palette={palette}
          aspect={aspect}
          lite={lite}
        />
      ))}
    </>
  );
}
