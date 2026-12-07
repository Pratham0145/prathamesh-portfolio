import type { Profile } from "@/types/portfolio";
import { Reveal } from "./Reveal";

export function AboutSection({ profile }: { profile: Profile }) {
  return (
    <section id="about" className="mx-auto max-w-4xl px-6 py-28">
      <Reveal><p className="eyebrow mb-6">— About</p></Reveal>
      <Reveal delay={80}>
        <h2 className="text-4xl leading-tight tracking-tight md:text-6xl">A little about how I think</h2>
      </Reveal>
      <Reveal delay={160}>
        <p className="mt-8 max-w-3xl text-lg leading-relaxed text-muted-foreground md:text-xl">{profile.bio}</p>
      </Reveal>
      <Reveal delay={240}>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-muted-foreground md:text-xl">
          Currently based in {profile.location}, working on {profile.specialization}.
        </p>
      </Reveal>
    </section>
  );
}
