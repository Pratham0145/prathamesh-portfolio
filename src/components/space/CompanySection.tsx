import type { Profile } from "@/types/portfolio";
import { Reveal } from "../Reveal";
import { Duration } from "../Duration";
import { COMPANY_AT, COMPANY_HOLD, stopScreenStyle } from "@/lib/journey";

/**
 * The screen inside the company nebula: company, role, location and experience length as real text over the scene.
 * With the 3D scene it is taller and its text stays pinned while the camera waits inside the cloud.
 */
export function CompanySection({ profile, tall }: { profile: Profile; tall: boolean }) {
  const facts: { label: string; value: React.ReactNode }[] = [
    { label: "Role", value: profile.role },
    { label: "Location", value: profile.location },
    { label: "Experience", value: <Duration start={profile.careerStart} /> },
  ];
  return (
    <section
      id="company"
      aria-labelledby="company-title"
      data-flight-at={COMPANY_AT}
      data-flight-hold={COMPANY_HOLD}
      data-fade={tall ? "stop" : undefined}
      style={tall ? stopScreenStyle : undefined}
      className="relative min-h-screen px-6"
    >
      <div
        data-fade-text
        className={`mx-auto flex min-h-screen w-full max-w-6xl items-center ${tall ? "sticky top-0" : ""}`}
      >
        <Reveal className="text-scrim text-scrim-strong w-full max-w-2xl">
          <p className="eyebrow text-primary">Company</p>
          <h2
            id="company-title"
            className="mt-4 text-5xl uppercase leading-[0.95] text-foreground md:text-8xl"
          >
            {profile.company}
          </h2>
          <dl className="mt-8 grid grid-cols-[auto_auto_auto] gap-x-5 gap-y-4 sm:mt-10 sm:grid-cols-3 sm:gap-6">
            {facts.map((fact) => (
              <div key={fact.label} className="border-t border-border pt-4">
                <dt className="eyebrow text-foreground/80">{fact.label}</dt>
                <dd className="mt-2 text-sm text-foreground sm:text-lg">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  );
}
