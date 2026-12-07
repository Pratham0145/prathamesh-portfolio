import { useEffect, useRef } from "react";
import type { Project } from "@/types/portfolio";
import { ProjectCard } from "./ProjectCard";
import { Reveal } from "./Reveal";

export function ProjectsSection({ projects }: { projects: Project[] }) {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const supportsScrollAnimation = CSS.supports("animation-timeline: view()");
    const desktop = window.matchMedia("(min-width: 768px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const items = [...(list.current?.children ?? [])] as HTMLElement[];
      const tops = items.map((item) => item.getBoundingClientRect().top);
      let active = 0;
      if (desktop.matches) {
        tops.forEach((top, i) => { if (top <= 96 + i * 8 + 2) active = i; });
      }
      items.forEach((li, i) => {
        // Once covered, only the three newest cards leave a visible edge.
        li.style.visibility = desktop.matches && active - i > 3 ? "hidden" : "visible";
        if (supportsScrollAnimation) return;
        const card = li.firstElementChild as HTMLElement | null;
        const next = items[i + 1];
        if (!card) return;
        if (!next || !desktop.matches || reduced.matches) { card.style.transform = ""; card.style.filter = ""; return; }
        const a = li.getBoundingClientRect(), b = next.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, 1 - (b.top - a.top) / Math.max(a.height, 1)));
        card.style.transform = `scale(${1 - 0.06 * p})`;
        card.style.filter = `brightness(${1 - 0.08 * p})`;
      });
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(frame); };
  }, []);

  const n = projects.length;
  return (
    <section id="projects" className="mx-auto max-w-6xl px-6 py-28">
      <Reveal><p className="eyebrow mb-6">— Projects</p></Reveal>
      <Reveal delay={80}><h2 className="mb-14 max-w-3xl text-4xl tracking-tight md:text-6xl">Things I've built and what they changed</h2></Reveal>
      <ol ref={list} className="project-stack space-y-8 md:space-y-[12vh]">
        {projects.map((project, index) => (
          <li key={project.id} className="project-stack-item"
            style={{ ["--top" as string]: `${96 + index * 8}px`, ["--start" as string]: `${(index / n) * 100}%`, ["--end" as string]: `${((index + 1) / n) * 100}%` }}>
            <ProjectCard project={project} index={index} />
          </li>
        ))}
      </ol>
    </section>
  );
}
