import { useEffect, useRef, useState } from "react";
import type { ImpactStat } from "@/types/portfolio";
import { Reveal } from "./Reveal";

function Counter({ stat }: { stat: ImpactStat }) {
  const ref = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(stat.value);
      return;
    }
    let frame = 0;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      const started = performance.now();
      const tick = (now: number) => {
        const progress = Math.min((now - started) / 1200, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setValue(Math.round(stat.value * eased));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.35 });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [stat.value]);

  return (
    <div ref={ref} className="border-l border-border pl-5">
      <p className="font-display text-4xl tabular-nums tracking-tight text-foreground md:text-5xl">
        {stat.prefix}{value}{stat.suffix}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground md:text-sm">{stat.label}</p>
    </div>
  );
}

export function ImpactStats({ stats }: { stats: ImpactStat[] }) {
  return (
    <section aria-labelledby="impact-heading" className="mx-auto max-w-5xl px-6 pb-20">
      <Reveal>
        <h2 id="impact-heading" className="eyebrow mb-8">— By the numbers</h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
          {stats.map((stat) => <Counter key={stat.label} stat={stat} />)}
        </div>
      </Reveal>
    </section>
  );
}
