import { ArrowDown } from "lucide-react";
import type { Profile } from "@/types/portfolio";
import { HERO_SCREENS } from "@/lib/journey";

const FIRST_THOUGHT_MS = 500;
const THOUGHT_GAP_MS = 750;

/**
 * `tall` gives the hero extra scroll length: its text stays pinned while the particles condense behind it.
 * `fade` lets the scroll fade that text out before the next stop's text appears.
 */
export function HeroSection({
  profile,
  tall = false,
  fade = false,
}: {
  profile: Profile;
  tall?: boolean;
  fade?: boolean;
}) {
  return (
    <section
      id="home"
      data-fade={fade ? "opening" : undefined}
      style={tall ? { minHeight: `${HERO_SCREENS * 100}vh` } : undefined}
      className="relative"
    >
      <div
        data-fade-text
        className="sticky top-0 flex min-h-screen items-center px-6 pb-28 pt-28 portrait:items-end [@media(max-height:640px)]:pb-10 [@media(max-height:640px)]:pt-[72px]"
      >
        <div className="mx-auto w-full max-w-6xl">
          <div className="text-scrim max-w-2xl">
            <h1 className="fade-word text-6xl uppercase leading-[0.9] text-foreground sm:text-7xl md:text-8xl lg:text-[7.5rem]">
              {profile.shortName}
            </h1>
            <p className="eyebrow fade-word mt-5" style={{ ["--d" as string]: "150ms" }}>
              {profile.role}
            </p>
            <div className="mt-7 space-y-1 md:space-y-2">
              {profile.thought.map((line, i) => (
                <p
                  key={line}
                  className="thought-line font-display text-2xl leading-tight text-foreground sm:text-3xl md:text-4xl lg:text-5xl"
                  style={{ ["--d" as string]: `${FIRST_THOUGHT_MS + i * THOUGHT_GAP_MS}ms` }}
                >
                  {line}
                </p>
              ))}
            </div>
          </div>
        </div>
        <ArrowDown
          aria-hidden
          className="scroll-hint-arrow absolute inset-x-0 bottom-8 mx-auto h-4 w-4 text-muted-foreground [@media(max-height:640px)]:hidden"
        />
      </div>
    </section>
  );
}
