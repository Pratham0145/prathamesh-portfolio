import * as THREE from "three";

/** A solid part that takes the scene's lights and reflections and still glows a little in its own color. */
export function Lit({
  color,
  glow = 0.45,
  toneMapped = true,
}: {
  color: string;
  glow?: number;
  toneMapped?: boolean;
}) {
  return (
    <meshStandardMaterial
      color={color}
      emissive={color}
      emissiveIntensity={glow}
      metalness={0.55}
      roughness={0.26}
      envMapIntensity={1.3}
      toneMapped={toneMapped}
    />
  );
}

/** A dark glossy body: it shows the lights as highlights. Pushed back a hair so line work drawn on it stays crisp. */
export function Gloss({ color, twoSided = false }: { color: string; twoSided?: boolean }) {
  return (
    <meshStandardMaterial
      color={color}
      metalness={0.9}
      roughness={0.2}
      envMapIntensity={1.5}
      side={twoSided ? THREE.DoubleSide : THREE.FrontSide}
      polygonOffset
      polygonOffsetFactor={1}
      polygonOffsetUnits={1}
    />
  );
}
