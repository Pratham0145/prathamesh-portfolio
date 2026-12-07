import type { Experience } from "@/types/portfolio";
import { formatMonth } from "@/lib/duration";
import { Reveal } from "./Reveal";
import { Duration } from "./Duration";

export function ExperienceSection({ experience }: { experience: Experience[] }) {
  return (
    <section id="experience" className="mx-auto max-w-5xl px-6 py-28">
      <Reveal><p className="eyebrow mb-6">— Experience</p></Reveal>
      <Reveal delay={80}>
        <h2 className="mb-14 text-4xl tracking-tight md:text-6xl">Where the work happened</h2>
      </Reveal>
      <div className="divide-y divide-border border-y border-border">
        {experience.map((exp, i) => (
          <div key={exp.company} className="grid gap-6 py-10 md:grid-cols-[80px_1fr_auto]">
            <div className="font-display text-3xl text-ink-soft">{String(i + 1).padStart(2, "0")}</div>
            <div className="min-w-0">
              <Reveal>
                <h3 className="text-2xl text-foreground md:text-3xl">
                  {exp.company} <span className="text-muted-foreground">— {exp.role}</span>
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">{exp.summary}</p>
              </Reveal>
              <ul className="mt-6 space-y-3">
                {exp.highlights.map((highlight, index) => (
                  <Reveal as="li" key={highlight} delay={index * 60} className="flex gap-3 text-sm leading-relaxed text-foreground/80">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" />
                    <span>{highlight}</span>
                  </Reveal>
                ))}
              </ul>
            </div>
            <div className="md:text-right">
              <span className="inline-block rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
                {formatMonth(exp.start)} — {exp.end ? formatMonth(exp.end) : "Present"}
              </span>
              <p className="mt-2 text-xs text-muted-foreground"><Duration start={exp.start} {...(exp.end ? { end: exp.end } : {})} /></p>
              <p className="mt-1 text-xs text-muted-foreground">{exp.location}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
