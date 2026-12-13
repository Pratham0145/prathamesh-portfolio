import { normalizeTool } from "./toolAliases";
import { hasSimpleIcon } from "./toolIcons";
import { categoryOf } from "./toolCategories";

export interface SortableProject {
  featured: boolean;
  order: number;
  date: string;
  title: string;
}

/** Featured first, then order ascending, then date newest first. */
export function sortProjects<T extends SortableProject>(projects: T[]): T[] {
  return [...projects].sort(
    (a, b) =>
      Number(b.featured) - Number(a.featured) ||
      a.order - b.order ||
      b.date.localeCompare(a.date) ||
      a.title.localeCompare(b.title),
  );
}

export function readMinutes(markdown: string): number {
  const words = markdown
    .replace(/```[\s\S]*?```/g, " code ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** Only impact lines that contain a real number. */
export const numericImpact = (items: string[]) => items.filter((t) => /\d/.test(t));

const TOPIC_TAGS = new Set(["agents", "rag"]);

/** Known products are tools; conceptual labels such as Agents and RAG stay topics. */
export function isBlogTool(tag: string): boolean {
  if (TOPIC_TAGS.has(normalizeTool(tag))) return false;
  return Boolean(categoryOf(tag) || hasSimpleIcon(tag));
}

export function splitPostTags(tags: string[]): { tools: string[]; topics: string[] } {
  return {
    tools: tags.filter(isBlogTool),
    topics: tags.filter((tag) => !isBlogTool(tag)),
  };
}

export function filterPostsByTag<T extends { tags: string[] }>(posts: T[], tag: string): T[] {
  if (!tag) return posts;
  const key = normalizeTool(tag);
  return posts.filter((post) => post.tags.some((item) => normalizeTool(item) === key));
}
