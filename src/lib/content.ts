import { parseFrontmatter, type Frontmatter } from "./frontmatter";
import { parsePost, sortPosts } from "./postParser";
import { collectTools, groupTools, sortProjects } from "./contentUtils";
import skills from "@/content/skills.json";
import type { BlogPost, Project } from "@/types/portfolio";

const projectFiles = import.meta.glob("/src/content/projects/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const blogFiles = import.meta.glob("/src/content/blog/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

const slugOf = (path: string) => path.split("/").pop()!.replace(/\.md$/, "");
const str = (d: Frontmatter, k: string) => (typeof d[k] === "string" || typeof d[k] === "number" ? String(d[k]) : "");
const list = (d: Frontmatter, k: string) => { const v = d[k]; return Array.isArray(v) ? v : typeof v === "string" && v ? [v] : []; };

export const projects: Project[] = sortProjects(
  Object.entries(projectFiles).map(([path, raw]) => {
    const { data, body } = parseFrontmatter(raw);
    return {
      id: slugOf(path), title: str(data, "title") || slugOf(path), subtitle: str(data, "subtitle"), date: str(data, "date"),
      role: str(data, "role"), featured: data["featured"] === true, order: typeof data["order"] === "number" ? data["order"] : 999,
      stack: list(data, "stack"), impact: list(data, "impact"), link: str(data, "link"), github: str(data, "github"),
      image: str(data, "image"), cover: str(data, "cover"), description: body,
    };
  }),
);

export const localPosts: BlogPost[] = sortPosts(Object.entries(blogFiles).map(([path, raw]) => parsePost(path, raw)));

export const tools: string[] = collectTools(projects.map((p) => p.stack), skills.extra, localPosts.map((p) => p.tags));
export const toolGroups = groupTools(tools);
