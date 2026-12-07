import { useEffect, useRef } from "react";
import { ArrowDown } from "lucide-react";
import type { Profile } from "@/types/portfolio";
import { SocialLinks } from "./SocialLinks";
import { Duration } from "./Duration";

export function HeroSection({ profile }: { profile: Profile }) {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = section.current;
    const enabled = window.matchMedia("(min-width: 768px) and (pointer: fine)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!element || !enabled) return;
    const onMove = (event: PointerEvent) => {
      const bounds = element.getBoundingClientRect();
      element.style.setProperty("--spot-x", `${event.clientX - bounds.left}px`);
      element.style.setProperty("--spot-y", `${event.clientY - bounds.top}px`);
    };
    element.addEventListener("pointermove", onMove, { passive: true });
    return () => element.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <section ref={section} id="home" className="relative flex min-h-screen flex-col items-center justify-center px-6 pt-32 pb-16 text-center">
      <div aria-hidden className="hero-spotlight" />
      <p className="eyebrow fade-word mb-8">
        {profile.role} · <Duration start={profile.careerStart} />
      </p>
      <h1 className="fade-word max-w-5xl text-5xl leading-[1.02] tracking-tight text-foreground sm:text-6xl md:text-8xl" style={{ ["--d" as string]: "150ms" }}>
        I teach machines to <em className="text-primary">think</em>, then make them ship.
      </h1>
      <p className="mt-8 max-w-2xl text-lg text-muted-foreground md:text-xl">
        {profile.thought.map((thought, index) => (
          <span key={thought} className="fade-word inline-block px-1" style={{ ["--d" as string]: `${700 + index * 650}ms` }}>{thought}</span>
        ))}
      </p>
      <div className="fade-word mt-10" style={{ ["--d" as string]: "2400ms" }}>
        <SocialLinks social={profile.social} />
      </div>
      <a href="#about" aria-label="Scroll to about" className="absolute bottom-8 text-muted-foreground transition hover:text-foreground">
        <ArrowDown className="h-5 w-5" />
      </a>
    </section>
  );
}
