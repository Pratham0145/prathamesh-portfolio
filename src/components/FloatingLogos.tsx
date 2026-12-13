import { useEffect, useRef } from "react";
import { toolLogo } from "@/lib/toolLogo";
import { SkillLogo } from "./SkillLogo";

const LAYERS = [
  { size: 26, opacity: 0.12, blur: 1.5 },
  { size: 36, opacity: 0.17, blur: 0 },
  { size: 48, opacity: 0.22, blur: 0 },
];

/** Deterministic per-index values so server and client render the same start positions. */
const seed = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function FloatingLogos({ tools }: { tools: string[] }) {
  const logos = tools
    .filter((name) => toolLogo(name).kind !== "badge")
    .slice(0, 16)
    .map((name) => ({ name }));
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const mobile = !window.matchMedia("(min-width: 768px)").matches;
    let w = window.innerWidth,
      h = window.innerHeight;
    const pointer = { x: -9999, y: -9999 };
    const bodies = logos.map((_, i) => {
      const layer = LAYERS[i % 3]!;
      const angle = seed(i, 3) * Math.PI * 2;
      const speed = 15 + seed(i, 4) * 25;
      return {
        x: seed(i, 1) * w,
        y: seed(i, 2) * h,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        ox: 0,
        oy: 0,
        rx: seed(i, 5) * 360,
        ry: seed(i, 6) * 360,
        rz: seed(i, 7) * 360,
        sr: 4 + seed(i, 8) * 10,
        bob: seed(i, 9) * Math.PI * 2,
        size: layer.size,
        elapsed: 0,
        turns: 0,
        nextTurn: 10 + seed(i, 10) * 10,
      };
    });
    let frame = 0,
      last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      bodies.forEach((b, i) => {
        const el = refs.current[i];
        if (!el) return;
        if (mobile && i >= 6) {
          el.style.display = "none";
          return;
        }
        b.elapsed += dt;
        if (b.elapsed >= b.nextTurn) {
          b.turns += 1;
          const turn = (seed(i, 20 + b.turns) - 0.5) * 0.9;
          const cos = Math.cos(turn),
            sin = Math.sin(turn);
          const vx = b.vx * cos - b.vy * sin;
          b.vy = b.vx * sin + b.vy * cos;
          b.vx = vx;
          b.elapsed = 0;
          b.nextTurn = 10 + seed(i, 40 + b.turns) * 10;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        const m = b.size;
        if (b.x < -m) b.x = w + m;
        else if (b.x > w + m) b.x = -m;
        if (b.y < -m) b.y = h + m;
        else if (b.y > h + m) b.y = -m;
        const dx = b.x - pointer.x,
          dy = b.y - pointer.y,
          d = Math.hypot(dx, dy);
        if (d < 140) {
          const f = (1 - d / 140) * 60 * dt * 6;
          b.ox += (dx / (d || 1)) * f;
          b.oy += (dy / (d || 1)) * f;
        }
        b.ox *= 0.95;
        b.oy *= 0.95;
        b.rx += b.sr * 0.6 * dt;
        b.ry += b.sr * dt;
        b.rz += b.sr * 0.4 * dt;
        b.bob += dt * 0.8;
        const by = Math.sin(b.bob) * 6;
        el.style.transform = `translate3d(${b.x + b.ox}px, ${b.y + b.oy + by}px, 0) rotateX(${b.rx}deg) rotateY(${b.ry}deg) rotateZ(${b.rz}deg)`;
      });
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const onVis = () => (document.hidden ? stop() : start());
    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    const onResize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
    };
    refs.current.forEach((el) => {
      if (el) {
        el.style.left = "0";
        el.style.top = "0";
      }
    });
    start();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ perspective: "800px" }}
    >
      {logos.map(({ name }, i) => {
        const layer = LAYERS[i % 3]!;
        return (
          <div
            key={name}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className={`float-logo absolute ${i >= 6 ? "hidden md:block" : ""}`}
            style={{
              left: `${seed(i, 1) * 92}%`,
              top: `${seed(i, 2) * 90}%`,
              opacity: layer.opacity,
              filter: layer.blur ? `blur(${layer.blur}px)` : undefined,
              width: layer.size,
              height: layer.size,
            }}
          >
            <SkillLogo name={name} className="h-full w-full text-[10px]" />
          </div>
        );
      })}
    </div>
  );
}
