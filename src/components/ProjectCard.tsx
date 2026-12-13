import { ArrowUpRight, Github, LockKeyhole } from "lucide-react";
import ReactMarkdown from "react-markdown";
import type { Project } from "@/types/portfolio";
import { numericImpact } from "@/lib/contentUtils";
import { ProjectCover } from "./ProjectCover";
import { AutoCover } from "./ProjectCover.auto";
import { SkillLogo } from "./SkillLogo";

function Impact({ text }: { text: string }) {
  const match = text.match(/^([+-]?\d+(?:\.\d+)?[M%+]*)\s+(.+)$/);
  return (
    <div className="border-l border-border pl-4">
      <p className="font-display text-2xl leading-tight tracking-tight text-foreground">
        {match?.[1] ?? text}
      </p>
      {match?.[2] && <p className="mt-1 text-xs text-muted-foreground">{match[2]}</p>}
    </div>
  );
}

export function ProjectCard({ project, index }: { project: Project; index: number }) {
  const impact = numericImpact(project.impact);
  return (
    <article className="group grid gap-6 p-6 md:grid-cols-2 md:items-center md:gap-8 md:p-8">
      <div className={index % 2 ? "md:order-2" : ""}>
        {project.image ? (
          <img
            src={project.image}
            alt={`${project.title} preview`}
            className="aspect-[2/1] w-full rounded-md border border-border object-cover"
          />
        ) : project.cover ? (
          <ProjectCover id={project.cover} title={project.title} />
        ) : (
          <AutoCover title={project.title} stack={project.stack} />
        )}
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow">
            {String(index + 1).padStart(2, "0")}
            {project.role ? ` · ${project.role}` : ""}
          </p>
          {project.featured && (
            <span className="rounded-full border border-primary/40 px-3 py-1 text-[10px] font-semibold tracking-widest text-foreground">
              FEATURED
            </span>
          )}
        </div>
        <h3 className="mt-3 text-3xl tracking-tight text-foreground">{project.title}</h3>
        {project.subtitle && (
          <p className="mt-1 text-sm text-muted-foreground">{project.subtitle}</p>
        )}
        <div className="mt-4 space-y-2 text-sm leading-relaxed text-muted-foreground">
          <ReactMarkdown>{project.description}</ReactMarkdown>
        </div>
        {impact.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-4">
            {impact.map((i) => (
              <Impact key={i} text={i} />
            ))}
          </div>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          {project.stack.map((name) => (
            <span
              key={name}
              className="group/chip group inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground"
            >
              <SkillLogo name={name} className="h-3.5 w-3.5 text-[7px]" />
              {name}
            </span>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {project.link && (
            <a
              href={project.link}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-xs font-medium tracking-widest text-primary-foreground"
            >
              LIVE PROJECT <ArrowUpRight className="h-4 w-4" />
            </a>
          )}
          {project.github && (
            <a
              href={project.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-foreground/60 px-5 py-2 text-xs font-medium tracking-widest text-foreground"
            >
              <Github className="h-4 w-4" /> CODE
            </a>
          )}
          {!project.link && !project.github && (
            <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
              <LockKeyhole className="h-3.5 w-3.5" /> Internal / confidential
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
