import { FOLDER, LIST_FALLBACK_URL, LIST_URL, RAW_BASE } from "./blogSource";
import { parsePost } from "./postParser";
import type { BlogPost } from "@/types/portfolio";

async function listFiles(): Promise<string[]> {
  try {
    const res = await fetch(LIST_URL, { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) throw new Error(`GitHub ${res.status}`);
    const items = (await res.json()) as { name: string; type: string }[];
    return items.filter((i) => i.type === "file" && i.name.endsWith(".md")).map((i) => i.name);
  } catch {
    const res = await fetch(LIST_FALLBACK_URL);
    if (!res.ok) throw new Error(`jsDelivr ${res.status}`);
    const { files } = (await res.json()) as { files: { name: string }[] };
    const prefix = `/${FOLDER}/`;
    return files
      .map((f) => f.name)
      .filter(
        (n) => n.startsWith(prefix) && n.endsWith(".md") && !n.slice(prefix.length).includes("/"),
      )
      .map((n) => n.slice(prefix.length));
  }
}

/** With `strict`, a listed post that fails to download is an error instead of a silent gap. */
export async function fetchRemotePosts(strict = false): Promise<BlogPost[]> {
  const names = await listFiles();
  const posts = await Promise.all(
    names.map(async (name) => {
      const res = await fetch(RAW_BASE + encodeURIComponent(name));
      if (!res.ok && strict) throw new Error(`Post ${name}: ${res.status}`);
      if (!res.ok) return null;
      return parsePost(name, await res.text(), RAW_BASE);
    }),
  );
  return posts.filter((p): p is BlogPost => p !== null);
}
