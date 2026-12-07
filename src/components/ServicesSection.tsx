import type { Service } from "@/types/portfolio";
import { Reveal } from "./Reveal";

export function ServicesSection({ services }: { services: Service[] }) {
  return (
    <section id="services" className="mx-auto max-w-5xl px-6 py-28">
      <Reveal><p className="eyebrow mb-6">— Focus</p></Reveal>
      <Reveal delay={80}>
        <h2 className="mb-14 text-4xl tracking-tight md:text-6xl">What I help teams ship</h2>
      </Reveal>
      <div className="grid gap-4 sm:grid-cols-2">
        {services.map((s, i) => (
          <Reveal key={s.name} delay={i * 80}>
            <div className="h-full rounded-lg border border-border bg-card p-7 shadow-paper transition duration-500 hover:-translate-y-1 hover:shadow-paper-lift">
              <p className="font-display text-xl text-ink-soft">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-3 text-2xl text-foreground">{s.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
