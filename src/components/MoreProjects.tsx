import { useState } from "react";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import type { Project } from "@/types/portfolio";
import { numericImpact } from "@/lib/contentUtils";
import {
  filterMoreProjects,
  moreProjects,
  moreProjectsFilter,
  moreProjectsFilters,
} from "@/lib/moreProjects";
import { ProjectCover } from "./ProjectCover";
import { ProjectPanel } from "./space/ProjectPanel";

const route = getRouteApi("/");
const labels = { all: "All", work: "Work", personal: "Personal" } as const;

/** A regular, collapsed section: no flight anchors or model registry entries. */
export function MoreProjects({ projects }: { projects: Project[] }) {
  const [expanded, setExpanded] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const { moreProjectsFilter: requestedFilter } = route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const cards = moreProjects(projects);
  const filter = moreProjectsFilter(requestedFilter, cards);
  const visible = filterMoreProjects(cards, filter);
  const openIndex = cards.findIndex((project) => project.id === openId);
  if (!cards.length) return null;

  return (
    <section
      id="more-projects"
      aria-labelledby="more-projects-title"
      className="relative mx-auto max-w-6xl scroll-mt-24 px-6 py-24"
    >
      <div className="rounded-xl border border-border bg-background/90 p-6 backdrop-blur-md sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <h2
            id="more-projects-title"
            className="text-3xl tracking-tight text-foreground sm:text-4xl"
          >
            More projects
          </h2>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls="more-projects-grid"
            onClick={() => setExpanded((value) => !value)}
            className="inline-flex items-center gap-2 rounded-full border border-primary px-5 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            {expanded ? "Show fewer projects" : "See more projects"}
            <ChevronDown
              aria-hidden
              className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`}
            />
          </button>
        </div>
        <div id="more-projects-grid" hidden={!expanded}>
          <div role="group" aria-label="Filter more projects" className="mt-8 flex flex-wrap gap-2">
            {moreProjectsFilters(cards).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() =>
                  void navigate({
                    search: (previous) => ({
                      ...previous,
                      moreProjectsFilter: value === "all" ? undefined : value,
                    }),
                    hash: "more-projects",
                    replace: true,
                    resetScroll: false,
                  })
                }
                className={`rounded-full border px-4 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary ${filter === value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary"}`}
              >
                {labels[value]}
              </button>
            ))}
          </div>
          <ul
            aria-label="More project cards"
            className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
          >
            {visible.map((project) => (
              <li key={project.id} className="min-w-0">
                <button
                  type="button"
                  aria-label={`Open ${project.title}`}
                  onClick={() => setOpenId(project.id)}
                  data-cursor="Open"
                  className="group flex h-full w-full flex-col gap-4 rounded-lg border border-border bg-card p-4 text-left transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                >
                  <div className="w-full" aria-hidden>
                    <ProjectCover id={project.cover || project.id} title={project.title} />
                  </div>
                  <span className="block font-display text-xl leading-snug text-foreground">
                    {project.title}
                  </span>
                  {project.subtitle && (
                    <span className="block text-sm leading-relaxed text-muted-foreground">
                      {project.subtitle}
                    </span>
                  )}
                  {project.stack.length > 0 && (
                    <span className="flex flex-wrap gap-1.5">
                      {project.stack.map((name) => (
                        <span
                          key={name}
                          className="rounded-full border border-border px-2 py-1 text-[11px] text-foreground"
                        >
                          {name}
                        </span>
                      ))}
                    </span>
                  )}
                  {numericImpact(project.impact).length > 0 && (
                    <span className="flex flex-wrap gap-1.5">
                      {numericImpact(project.impact).map((impact) => (
                        <span
                          key={impact}
                          className="rounded-full border border-primary/40 bg-primary/10 px-2 py-1 text-[11px] font-medium text-primary"
                        >
                          {impact}
                        </span>
                      ))}
                    </span>
                  )}
                  <span className="mt-auto inline-flex items-center gap-2 pt-2 text-xs font-medium text-primary">
                    View details <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {!visible.length && (
            <p className="mt-6 text-sm text-muted-foreground">No projects in this group.</p>
          )}
        </div>
      </div>
      <ProjectPanel
        project={cards[openIndex] ?? null}
        index={Math.max(0, openIndex)}
        tint="var(--layer-1)"
        onClose={() => setOpenId(null)}
      />
    </section>
  );
}
