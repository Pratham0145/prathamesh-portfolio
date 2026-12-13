import { useEffect, useRef, useState } from "react";

const TEXT_SEL = "p, h1, h2, h3, h4, li, blockquote, td";
const NATIVE_SEL = "input, textarea, select, pre, code, [contenteditable]";

/** Ink-dot cursor with trailing ring and faint canvas trail. Desktop fine pointer only. */
export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ok =
      window.matchMedia("(pointer: fine) and (min-width: 768px)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setEnabled(ok);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    root.classList.add("ink-cursor");
    const c = canvas.current!,
      ctx = c.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;
    const size = () => {
      c.width = innerWidth * dpr;
      c.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const pos = { x: -100, y: -100 },
      ringPos = { x: -100, y: -100 };
    const trail: { x: number; y: number; t: number }[] = [];
    let frame = 0,
      visible = false;

    const loop = (now: number) => {
      ringPos.x += (pos.x - ringPos.x) * 0.18;
      ringPos.y += (pos.y - ringPos.y) * 0.18;
      dot.current!.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      ring.current!.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0)`;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      while (trail.length && now - trail[0]!.t > 400) trail.shift();
      for (const p of trail) {
        const a = 1 - (now - p.t) / 400;
        ctx.fillStyle = `rgba(43,43,43,${0.12 * a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2 * a + 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      frame = requestAnimationFrame(loop);
    };
    const setState = (target: Element | null) => {
      const r = ring.current!,
        d = dot.current!;
      const native = target?.closest(NATIVE_SEL);
      const card = target?.closest<HTMLElement>("[data-cursor]");
      const link = target?.closest("a, button, [role='button'], summary, label");
      r.dataset["state"] = native ? "hidden" : link ? "link" : card ? "label" : "";
      d.dataset["state"] = native
        ? "hidden"
        : !link && !card && target?.closest(TEXT_SEL)
          ? "text"
          : "";
      label.current!.textContent = !native && !link && card ? (card.dataset["cursor"] ?? "") : "";
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pos.x = e.clientX;
      pos.y = e.clientY;
      if (!visible) {
        visible = true;
        ringPos.x = pos.x;
        ringPos.y = pos.y;
        root.classList.add("ink-cursor-on");
      }
      if (trail.length < 24) trail.push({ x: pos.x, y: pos.y, t: performance.now() });
    };
    const onOver = (e: PointerEvent) => setState(e.target as Element);
    const onDown = () => ring.current!.classList.add("is-down");
    const onUp = () => ring.current!.classList.remove("is-down");
    const onLeave = () => {
      visible = false;
      root.classList.remove("ink-cursor-on");
    };
    const onVis = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(frame);
      root.classList.remove("ink-cursor", "ink-cursor-on");
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", size);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div aria-hidden className="ink-cursor-layer pointer-events-none fixed inset-0 z-[100]">
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      <div ref={ring} className="ink-ring" data-testid="cursor-ring">
        <span ref={label} className="ink-ring-label" />
      </div>
      <div ref={dot} className="ink-dot" data-testid="cursor-dot" />
    </div>
  );
}
