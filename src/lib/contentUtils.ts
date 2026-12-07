import { normalizeTool } from "./toolAliases";
import { hasSimpleIcon } from "./toolIcons";
import { CATEGORY_ORDER, MORE_TOOLS, categoryOf } from "./toolCategories";

export interface SortableProject { featured: boolean; order: number; date: string; title: string }

/** Featured first, then order ascending, then date newest first. */
export function sortProjects<T extends SortableProject>(projects: T[]): T[] {
  return [...projects].sort((a, b) =>
    Number(b.featured) - Number(a.featured) || a.order - b.order || b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

export function readMinutes(markdown: string): number {
  const words = markdown.replace(/```[\s\S]*?```/g, " code ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** Only impact lines that contain a real number. */
export const numericImpact = (items: string[]) => items.filter((t) => /\d/.test(t));

/** Unique tools from projects + extras + any blog tag with an official Simple Icon. */
export function collectTools(stacks: string[][], extra: string[], tags: string[][]): string[] {
  const seen = new Map<string, string>();
  const add = (n: string) => { const k = normalizeTool(n); if (k && !seen.has(k)) seen.set(k, n.trim()); };
  stacks.flat().forEach(add);
  extra.forEach(add);
  tags.flat().forEach((tag) => { if (categoryOf(tag) || hasSimpleIcon(tag)) add(tag); });
  return [...seen.values()];
}

export function groupTools(tools: string[]): { group: string; items: string[] }[] {
  const groups = new Map<string, string[]>();
  for (const t of tools) {
    const g = categoryOf(t) ?? MORE_TOOLS;
    groups.set(g, [...(groups.get(g) ?? []), t]);
  }
  return [...CATEGORY_ORDER, MORE_TOOLS].filter((g) => groups.has(g)).map((g) => ({ group: g, items: groups.get(g)! }));
}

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
