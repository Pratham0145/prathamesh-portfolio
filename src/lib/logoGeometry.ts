import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";

/** One solid piece of a logo: a beveled slab in logo space, normalised so the whole logo fits a 1 x 1 square, centred. */
export interface LogoPiece {
  geometry: THREE.BufferGeometry;
  /** 0 for the lowest piece; later pieces of a multi-part logo sit slightly proud of earlier ones. */
  layer: number;
}

/** Above this many triangles a logo is rebuilt with a coarser curve. */
const MAX_TRIANGLES = 5000;

/** A mirrored geometry has its triangles wound the wrong way; swap two vertices of each to put them right. */
function flipWinding(geometry: THREE.BufferGeometry) {
  for (const attribute of Object.values(geometry.attributes)) {
    const size = attribute.itemSize;
    const array = attribute.array as Float32Array;
    for (let tri = 0; tri < attribute.count; tri += 3) {
      for (let k = 0; k < size; k += 1) {
        const a = (tri + 1) * size + k;
        const b = (tri + 2) * size + k;
        const swap = array[a] ?? 0;
        array[a] = array[b] ?? 0;
        array[b] = swap;
      }
    }
    attribute.needsUpdate = true;
  }
}

/** Extrudes shapes with a soft bevel; `unit` is the size of the drawing's units (a 24-unit icon has unit 1). */
function extrude(shapes: THREE.Shape[], unit: number, depth: number, detail = 1) {
  const geometry = new THREE.ExtrudeGeometry(shapes, {
    depth: depth * unit,
    bevelEnabled: true,
    bevelThickness: 0.45 * unit,
    bevelSize: 0.35 * unit,
    bevelOffset: -0.2 * unit,
    bevelSegments: detail > 1 ? 1 : 2,
    curveSegments: detail > 1 ? 2 : 5,
  });
  // SVG is y-down: mirror it upright.
  geometry.scale(1, -1, 1);
  flipWinding(geometry);
  return geometry;
}

/** Centres all pieces on the same origin and scales them together so the logo's longest side is 1. */
function normalise(pieces: THREE.BufferGeometry[]): THREE.BufferGeometry[] {
  const box = new THREE.Box3();
  for (const geometry of pieces) {
    geometry.computeBoundingBox();
    if (geometry.boundingBox) box.union(geometry.boundingBox);
  }
  if (box.isEmpty()) return pieces;
  const centre = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const scale = 1 / Math.max(size.x, size.y, 1e-6);
  for (const geometry of pieces) {
    geometry.translate(-centre.x, -centre.y, -box.min.z);
    geometry.scale(scale, scale, scale);
    // Sit centred in depth too, so turning it spins it about its middle.
    geometry.translate(0, 0, -(size.z * scale) / 2);
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  }
  return pieces;
}

/** A Simple Icons (or custom) 24 x 24 path as one solid, beveled piece. */
export function pathLogoPieces(path: string, evenodd: boolean): LogoPiece[] {
  const rule = evenodd ? "evenodd" : "nonzero";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill-rule="${rule}" clip-rule="${rule}" d="${path}"/></svg>`;
  const data = new SVGLoader().parse(svg);
  const shapes = data.paths.flatMap((shapePath) => shapePath.toShapes());
  if (!shapes.length) return [];
  let solid = extrude(shapes, 1, 4.5);
  // Intricate logos (a penguin, a hugging face) get a coarser curve so no one logo costs a lot to draw.
  if (solid.attributes.position && solid.attributes.position.count / 3 > MAX_TRIANGLES) {
    solid.dispose();
    solid = extrude(shapes, 1, 4.5, 2);
  }
  const [geometry] = normalise([solid]);
  return geometry ? [{ geometry, layer: 0 }] : [];
}

/**
 * A logo file as solid pieces: every filled path becomes a slab, each a little deeper than the one before, so a
 * multi-part logo (a disc with wedges on it) reads as a relief. Strokes and unfilled paths are skipped.
 * At most `maxPieces` are kept, the largest by area, to keep the mesh light.
 */
export async function fileLogoPieces(src: string, maxPieces = 6): Promise<LogoPiece[]> {
  const response = await fetch(src);
  if (!response.ok) return [];
  return svgTextPieces(await response.text(), maxPieces);
}

/** The pieces of a logo drawn in SVG text (see fileLogoPieces). */
export function svgTextPieces(text: string, maxPieces = 6): LogoPiece[] {
  const data = new SVGLoader().parse(text);
  // three's SVGLoader hands back the <svg> element itself as `xml`; some versions hand back the document.
  const holder = data.xml as unknown as { documentElement?: Element };
  const svg = (holder.documentElement ?? data.xml) as Element;
  const viewBox = svg
    .getAttribute?.("viewBox")
    ?.split(/[\s,]+/)
    .map(Number);
  const drawing = Math.max(viewBox?.[2] ?? 0, viewBox?.[3] ?? 0, 24);
  const unit = drawing / 24;
  const parts: { shapes: THREE.Shape[]; area: number }[] = [];
  for (const shapePath of data.paths) {
    const style = shapePath.userData?.style as { fill?: string } | undefined;
    const fill = style?.fill;
    if (!fill || fill === "none") continue;
    const shapes = shapePath.toShapes();
    if (!shapes.length) continue;
    const area = shapes.reduce((sum, shape) => {
      const box = new THREE.Box2().setFromPoints(shape.getPoints(4));
      const sized = box.getSize(new THREE.Vector2());
      return sum + sized.x * sized.y;
    }, 0);
    parts.push({ shapes, area });
  }
  // Largest first: it is the base, and smaller parts stand proud of it.
  const kept = parts.sort((a, b) => b.area - a.area).slice(0, maxPieces);
  if (!kept.length) return [];
  const geometries = normalise(kept.map((part, i) => extrude(part.shapes, unit, 2.5 + i * 1.4)));
  return geometries.map((geometry, layer) => ({ geometry, layer }));
}
