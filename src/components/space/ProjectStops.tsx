import { useState, type CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Project } from "@/types/portfolio";
import { PROJECT_HOLD, PROJECT_STOPS, stopAt, stopScreenStyle } from "@/lib/journey";
import { layerToken } from "@/lib/layers";
import type { ProjectStop } from "@/lib/projectStops";
import { Reveal } from "../Reveal";
import { SceneIcon } from "./SceneIcon";
import { ProjectPanel } from "./ProjectPanel";

/**
 * The screens after the opening. With the 3D scene each project that has a model gets a screen of its own: the camera
 * pauses beside the model while the title, subtitle and stack stay pinned as real text. Without it (and on the server)
 * the projects are a plain card grid. Either way a click opens the project's detail panel.
 */
export function ProjectStops({
  projects,
  stops,
  scene,
}: {
  projects: Project[];
  stops: ProjectStop<Project>[];
  scene: boolean;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const openIndex = projects.findIndex((project) => project.id === openId);
  const panel = (
    <ProjectPanel
      project={projects[openIndex] ?? null}
      index={Math.max(0, openIndex)}
      tint={`var(${layerToken(Math.max(0, openIndex))})`}
      onClose={() => setOpenId(null)}
    />
  );
  if (scene && stops.length) {
    return (
      <>
        {stops.map(({ project, at, hue }, i) => {
          const tint = `var(${layerToken(hue)})`;
          return (
            <section
              key={project.id}
              id={`stop-${project.id}`}
              aria-labelledby={`stop-${project.id}-title`}
              data-project-stop={project.id}
              data-flight-at={at}
              data-flight-hold={PROJECT_HOLD}
              data-fade="stop"
              style={{ ...stopScreenStyle, "--primary": tint, "--ring": tint } as CSSProperties}
              className="relative px-6"
            >
              <div
                data-fade-text
                className="sticky top-0 mx-auto flex min-h-screen w-full max-w-6xl items-center portrait:items-end portrait:pb-14"
              >
                <Reveal className="text-scrim w-full max-w-md">
                  <p className="eyebrow text-primary">Project {String(i + 1).padStart(2, "0")}</p>
                  <h2
                    id={`stop-${project.id}-title`}
                    className="mt-3 text-3xl uppercase leading-[0.95] text-foreground sm:text-5xl md:mt-4 md:text-6xl"
                  >
                    {project.title}
                  </h2>
                  {project.subtitle && (
                    <p className="mt-3 text-base leading-relaxed text-foreground/85 md:mt-5 md:text-lg">
                      {project.subtitle}
                    </p>
                  )}
                  {project.stack.length > 0 && (
                    <ul aria-label="Stack" className="mt-4 flex flex-wrap gap-2 md:mt-6">
                      {project.stack.map((tool) => (
                        <li
                          key={tool}
                          className="rounded-full border border-primary/50 bg-card/70 px-3 py-1 text-xs font-medium text-foreground backdrop-blur-md"
                        >
                          {tool}
                        </li>
                      ))}
                    </ul>
                  )}
                  <button
                    type="button"
                    data-cursor="Open"
                    aria-label={`Open ${project.title}`}
                    onClick={() => setOpenId(project.id)}
                    className="mt-5 inline-flex items-center gap-2 rounded-full border border-primary bg-background/75 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:bg-primary focus-visible:text-primary-foreground md:mt-8"
                  >
                    View details
                    <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
                  </button>
                </Reveal>
              </div>
            </section>
          );
        })}
        {panel}
      </>
    );
  }
  return (
    <section
      id="case-studies"
      aria-labelledby="case-studies-title"
      data-flight-at={stopAt(PROJECT_STOPS[0])}
      data-flight-hold={PROJECT_HOLD}
      className="relative flex min-h-screen items-center px-6 py-24"
    >
      <div className="mx-auto w-full max-w-6xl">
        <Reveal className="text-scrim max-w-md">
          <p className="eyebrow">Proof</p>
          <h2
            id="case-studies-title"
            className="mt-4 text-6xl uppercase leading-[0.95] text-foreground md:text-8xl"
          >
            Case studies
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-foreground/85">
            Pick one to open its details.
          </p>
        </Reveal>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {projects.map((project, i) => (
            <li key={project.id}>
              <button
                type="button"
                onClick={() => setOpenId(project.id)}
                data-cursor="Open"
                className="grid h-full w-full grid-cols-[auto_minmax(0,1fr)] items-start gap-4 rounded-lg border border-border bg-card/85 p-5 text-left backdrop-blur-md transition hover:border-primary"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-border text-primary">
                  <SceneIcon scene={project.scene} />
                </span>
                <span className="min-w-0">
                  <span className="eyebrow block">S{i + 1}</span>
                  <span className="mt-1 block font-display text-lg leading-snug text-foreground">
                    {project.title}
                  </span>
                  {project.subtitle && (
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {project.subtitle}
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {panel}
    </section>
  );
}
