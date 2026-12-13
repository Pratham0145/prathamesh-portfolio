import * as THREE from "three";

/** Repeatable pseudo-random number in 0..1 for item `i`, stream `k`. */
export const seeded = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
export const smooth = (n: number) => {
  const t = Math.min(1, Math.max(0, n));
  return t * t * (3 - 2 * t);
};

let glow: THREE.CanvasTexture | null = null;
/** Soft round glow for sprites, drawn once. */
export function glowTexture(): THREE.CanvasTexture {
  if (glow) return glow;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.35, "rgba(255,255,255,0.35)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  }
  glow = new THREE.CanvasTexture(canvas);
  return glow;
}

/** Line drawing of a small card: outline, a title line, `rows` text lines and, optionally, a mini bar chart. */
export function cardLines(w: number, h: number, rows: number, bars = 0): THREE.BufferGeometry {
  const x = w / 2;
  const y = h / 2;
  const points: number[] = [];
  const line = (ax: number, ay: number, bx: number, by: number) =>
    points.push(ax, ay, 0, bx, by, 0);
  line(-x, -y, x, -y);
  line(x, -y, x, y);
  line(x, y, -x, y);
  line(-x, y, -x, -y);
  const pad = w * 0.12;
  const top = y - h * 0.2;
  line(-x + pad, top, -x + pad + w * 0.34, top);
  line(-x + pad, top - h * 0.03, -x + pad + w * 0.34, top - h * 0.03);
  const reach = bars ? 0.36 : 0.76;
  for (let r = 0; r < rows; r += 1) {
    const ry = top - (r + 1) * h * 0.17;
    line(-x + pad, ry, -x + pad + w * (reach - 0.12 * (r % 3)), ry);
  }
  const base = -y + h * 0.14;
  const width = w * 0.09;
  for (let b = 0; b < bars; b += 1) {
    const left = x - pad - (bars - b) * width * 1.5;
    const height = h * (0.2 + 0.14 * ((b * 2 + 1) % 3));
    line(left, base, left, base + height);
    line(left, base + height, left + width, base + height);
    line(left + width, base + height, left + width, base);
    line(left, base, left + width, base);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  return geometry;
}

/** A speech bubble with a tail and three typing dots cut out. */
export function bubbleGeometry(): THREE.ShapeGeometry {
  const w = 0.2;
  const h = 0.13;
  const r = 0.09;
  const shape = new THREE.Shape();
  shape.moveTo(-w + r, -h);
  shape.lineTo(-0.1, -h);
  shape.lineTo(-0.13, -h - 0.09);
  shape.lineTo(-0.01, -h);
  shape.lineTo(w - r, -h);
  shape.quadraticCurveTo(w, -h, w, -h + r);
  shape.lineTo(w, h - r);
  shape.quadraticCurveTo(w, h, w - r, h);
  shape.lineTo(-w + r, h);
  shape.quadraticCurveTo(-w, h, -w, h - r);
  shape.lineTo(-w, -h + r);
  shape.quadraticCurveTo(-w, -h, -w + r, -h);
  for (const cx of [-0.09, 0, 0.09]) {
    shape.holes.push(new THREE.Path().absarc(cx, 0, 0.026, 0, Math.PI * 2, true));
  }
  return new THREE.ShapeGeometry(shape, 8);
}

/** A circle of line in the XZ plane, for <lineLoop>. */
export function ringLine(radius: number, segments = 72): THREE.BufferGeometry {
  const points: number[] = [];
  for (let i = 0; i < segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2;
    points.push(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  return geometry;
}
