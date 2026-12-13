import { parseFrontmatter, type Frontmatter } from "./frontmatter";
import type { BlogPost } from "@/types/portfolio";

const str = (d: Frontmatter, k: string) =>
  typeof d[k] === "string" || typeof d[k] === "number" ? String(d[k]) : "";

/** Comma string or list → trimmed tags, max 5. */
export function toTags(value: Frontmatter[string] | undefined): string[] {
  const items = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  return [...new Set(items.map((t) => t.trim()).filter(Boolean))].slice(0, 5);
}

/** Relative paths resolve against the posts folder; absolute URLs and site paths stay. */
export function resolveUrl(path: string, base: string): string {
  const p = path.trim();
  if (!p || !base || /^(https?:|data:|\/)/.test(p)) return p;
  return base + p.replace(/^\.\//, "");
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[*_`#]/g, "")
    .replace(/\s+/g, " ")
    .trim();

export function cleanBody(
  body: string,
  opts: { title: string; cover: string; base: string },
): string {
  let lines = body.split(/\r?\n/);
  // drop a lone italic label line such as *Hook*
  lines = lines.filter((l) => !/^\s*[*_][A-Za-z][\w-]*[*_]\s*$/.test(l));
  // first image line equal to cover
  const imgIdx = lines.findIndex((l) => /^\s*!\[[^\]]*\]\([^)]+\)\s*$/.test(l));
  if (imgIdx !== -1 && opts.cover) {
    const src = lines[imgIdx]!.match(/\]\(([^)\s]+)/)?.[1] ?? "";
    if (resolveUrl(src, opts.base) === opts.cover) lines.splice(imgIdx, 1);
  }
  // first H1 matching the title
  const h1 = lines.findIndex((l) => /^#\s+/.test(l));
  if (h1 !== -1 && norm(lines[h1]!.replace(/^#\s+/, "")) === norm(opts.title)) lines.splice(h1, 1);
  let out = lines.join("\n").trim();
  // relative images in body
  out = out.replace(
    /(!\[[^\]]*\]\()([^)\s]+)/g,
    (_, pre: string, src: string) => pre + resolveUrl(src, opts.base),
  );
  // citations 【source: URL】 → numbered superscripts + Sources list
  const sources: string[] = [];
  out = out.replace(/【\s*source:\s*([^】\s]+)\s*】/gi, (_, url: string) => {
    let n = sources.indexOf(url);
    if (n === -1) n = sources.push(url) - 1;
    return `[\\[${n + 1}\\]](${url} "cite")`;
  });
  if (sources.length)
    out += `\n\n## Sources\n\n${sources.map((u, i) => `${i + 1}. <${u}>`).join("\n")}\n`;
  return out;
}

/** Works for agent posts (meta_description, keywords, cover_image, date in filename) and hand-written ones. */
export function parsePost(filename: string, raw: string, base = ""): BlogPost {
  const slug = filename.split("/").pop()!.replace(/\.md$/, "");
  const { data, body } = parseFrontmatter(raw);
  const title = str(data, "title") || slug;
  const date = str(data, "date") || (slug.match(/^(\d{4}-\d{2}-\d{2})/)?.[1] ?? "");
  const cover = resolveUrl(str(data, "cover_image") || str(data, "cover"), base);
  return {
    slug,
    title,
    date,
    cover,
    summary: str(data, "meta_description") || str(data, "summary"),
    tags: toTags(data["keywords"] ?? data["tags"]),
    body: cleanBody(body, { title, cover, base }),
  };
}

export const sortPosts = (posts: BlogPost[]) =>
  [...posts].sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

/** Remote and local merged; a local file with the same slug wins. */
export function mergePosts(remote: BlogPost[], local: BlogPost[]): BlogPost[] {
  const map = new Map(remote.map((p) => [p.slug, p]));
  for (const p of local) map.set(p.slug, p);
  return sortPosts([...map.values()]);
}
