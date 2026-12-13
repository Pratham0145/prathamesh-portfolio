import { useState, type CSSProperties } from "react";
import { SKILLS_AT, SKILLS_HOLD, stopScreenStyle } from "@/lib/journey";
import { CONSTELLATION } from "@/lib/skillField";
import { skillToken } from "@/lib/layers";
import { sceneBridge } from "@/lib/sceneBridge";
import { Reveal } from "../Reveal";
import { SkillsList, SkillsPanel } from "./SkillsPanel";

interface Group {
  group: string;
  items: string[];
}

/**
 * The skills stop. With the 3D scene the logos float behind this screen as a constellation, one cluster per category:
 * the category names and (on desktop) the logo names here are moved into place by the scene, the heading sits at the
 * top so the logos fill the view, and the full list stays in the page for
 * screen readers and search engines. Without the scene the same list is shown as plain text.
 */
export function SkillsStop({
  groups,
  clusters,
  scene,
}: {
  /** Every tool, by category. */
  groups: Group[];
  /** The categories that float as clusters, in the scene's order. */
  clusters: Group[];
  scene: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section
      id="skills"
      aria-labelledby="skills-title"
      data-flight-at={SKILLS_AT}
      data-flight-hold={SKILLS_HOLD}
      data-fade={scene ? "stop" : undefined}
      style={scene ? stopScreenStyle : undefined}
      className={`relative px-6 ${scene ? "" : "py-28"}`}
    >
      <div
        data-fade-text
        className={
          scene
            ? "sticky top-0 flex min-h-screen items-start justify-center pt-20 [@media(max-height:640px)]:pt-16"
            : "mx-auto w-full max-w-5xl"
        }
      >
        <Reveal className={scene ? "text-scrim max-w-xl text-center" : ""}>
          <p className="eyebrow text-primary">Skills</p>
          <h2
            id="skills-title"
            className={
              scene
                ? "mt-2 text-2xl uppercase leading-none text-foreground sm:text-3xl"
                : "mt-3 text-3xl uppercase leading-[0.95] text-foreground sm:text-5xl md:text-6xl"
            }
          >
            The tools in my hands
          </h2>
          {scene && (
            <button
              type="button"
              data-view-skills
              onClick={() => setOpen(true)}
              className="mt-3 rounded-full border border-border bg-background/75 px-4 py-1.5 text-xs font-medium text-foreground backdrop-blur-md transition-colors hover:border-primary/60 hover:text-primary focus-visible:border-primary"
            >
              View all skills
            </button>
          )}
        </Reveal>
        {scene && <SkillsPanel groups={groups} open={open} onClose={() => setOpen(false)} />}
        {scene &&
          clusters.map((cluster, i) => (
            <p
              key={cluster.group}
              aria-hidden
              data-skill-label
              ref={(element) => {
                sceneBridge.skillLabels[i] = element;
                return () => {
                  sceneBridge.skillLabels[i] = null;
                };
              }}
              style={{ color: `var(${skillToken(i)})` } as CSSProperties}
              className="pointer-events-none fixed left-0 top-0 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.12em] opacity-0 sm:text-xs sm:tracking-[0.25em]"
            >
              {cluster.group}
            </p>
          ))}
        {scene &&
          clusters.flatMap((cluster) =>
            cluster.items.slice(0, CONSTELLATION.full).map((name) => (
              <p
                key={name}
                aria-hidden
                data-skill-name
                ref={(element) => {
                  if (element) sceneBridge.skillNames.set(name, element);
                  return () => {
                    sceneBridge.skillNames.delete(name);
                  };
                }}
                style={{ textShadow: "0 0 6px var(--background), 0 0 2px var(--background)" }}
                className="pointer-events-none fixed left-0 top-0 hidden whitespace-nowrap text-[11px] font-medium text-foreground/90 opacity-0 md:block"
              >
                {name}
              </p>
            )),
          )}
        {scene ? (
          <div className="sr-only">
            <SkillsList groups={groups} logos={false} />
          </div>
        ) : (
          <div className="mt-12 rounded-lg border border-border bg-card/85 p-6 backdrop-blur-md md:p-8">
            <SkillsList groups={groups} />
          </div>
        )}
      </div>
    </section>
  );
}
