import { parseFrontmatter, type Frontmatter } from "./frontmatter";
import { parsePost, sortPosts } from "./postParser";
import { sortProjects } from "./contentUtils";
import { LOGO_GROUPS, SKILLS, SKILL_GROUPS } from "./skills";
import type { BlogPost, Project } from "@/types/portfolio";
import { toScene } from "./scenes";
import { groupProjects, toGroup } from "./projectGroups";

const projectFiles = import.meta.glob("/src/content/projects/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const blogFiles = import.meta.glob("/src/content/blog/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const slugOf = (path: string) => path.split("/").pop()!.replace(/\.md$/, "");
const str = (d: Frontmatter, k: string) =>
  typeof d[k] === "string" || typeof d[k] === "number" ? String(d[k]) : "";
const list = (d: Frontmatter, k: string) => {
  const v = d[k];
  return Array.isArray(v) ? v : typeof v === "string" && v ? [v] : [];
};

export const projects: Project[] = sortProjects(
  Object.entries(projectFiles).map(([path, raw]) => {
    const { data, body } = parseFrontmatter(raw);
    return {
      id: slugOf(path),
      title: str(data, "title") || slugOf(path),
      subtitle: str(data, "subtitle"),
      date: str(data, "date"),
      role: str(data, "role"),
      featured: data["featured"] === true,
      order: typeof data["order"] === "number" ? data["order"] : 999,
      stack: list(data, "stack"),
      impact: list(data, "impact"),
      link: str(data, "link"),
      github: str(data, "github"),
      image: str(data, "image"),
      cover: str(data, "cover"),
      scene: toScene(data["scene"]),
      group: toGroup(data["group"]),
      description: body,
    };
  }),
);

/** main: the five project stops; earlier/personal: More projects; labs: kept off home. */
export const projectGroups = groupProjects(projects);

export const localPosts: BlogPost[] = sortPosts(
  Object.entries(blogFiles).map(([path, raw]) => parsePost(path, raw)),
);

/** The curated skills (src/content/skills.json only), flat and by category. */
export const tools: string[] = SKILLS;
export const toolGroups = SKILL_GROUPS;
/** The skills that have a real logo, by category: the clusters of the skills constellation. */
export const logoGroups = LOGO_GROUPS;
