import { SkillLogo } from "./SkillLogo";
import { Reveal } from "./Reveal";

function MarqueeRow({ items, reverse = false }: { items: string[]; reverse?: boolean }) {
  return (
    <div className="logo-marquee overflow-hidden" aria-hidden={reverse || undefined} aria-label={reverse ? undefined : "Technology logos"}>
      <div className={`marquee-track ${reverse ? "marquee-reverse" : ""}`}>
        {[0, 1].map((copy) => (
          <div key={copy} className="marquee-group" aria-hidden={copy === 1}>
            {items.map((name) => (
              <span key={`${copy}-${name}`} className="group inline-flex shrink-0 items-center gap-2.5 rounded-full border border-border bg-card px-4 py-2 text-sm text-muted-foreground shadow-paper">
                <SkillLogo name={name} className="h-4 w-4 text-[8px]" />{name}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkillsSection({ groups, tools }: { groups: { group: string; items: string[] }[]; tools: string[] }) {
  return (
    <section id="skills" className="relative py-28">
      <div className="mx-auto max-w-5xl px-6">
        <Reveal><p className="eyebrow mb-6">— Skills</p></Reveal>
        <Reveal delay={80}><h2 className="mb-14 text-4xl tracking-tight md:text-6xl">The tools in my hands</h2></Reveal>
        <div className="space-y-12">
          {groups.map((group, index) => (
            <Reveal key={group.group} delay={Math.min(index * 60, 180)}>
              <p className="eyebrow mb-5">{group.group}</p>
              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {group.items.map((name) => (
                  <li key={name} className="group flex min-h-32 flex-col items-center justify-center gap-4 rounded-lg border border-border bg-card p-4 text-center shadow-paper transition hover:-translate-y-1 hover:shadow-paper-lift">
                    <SkillLogo name={name} className="h-10 w-10 text-xs" />
                    <span className="text-sm text-foreground">{name}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
      <Reveal delay={100} className="mt-16 space-y-4">
        <MarqueeRow items={tools.filter((_, i) => i % 2 === 0)} />
        <MarqueeRow items={tools.filter((_, i) => i % 2 === 1)} reverse />
      </Reveal>
    </section>
  );
}
