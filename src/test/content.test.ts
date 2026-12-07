/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { parseFrontmatter } from "../lib/frontmatter";
import { toolSlug } from "../lib/toolAliases";
import { categoryOf } from "../lib/toolCategories";
import { collectTools, filterPostsByTag, groupTools, numericImpact, sortProjects, splitPostTags } from "../lib/contentUtils";
import { bundledToolIcon, hasSimpleIcon } from "../lib/toolIcons";

describe("content", () => {
  test("frontmatter parses scalars and lists", () => {
    const { data, body } = parseFrontmatter("---\ntitle: X\nfeatured: true\norder: 2\ndate: 2025-01\nstack: [A, B]\nimpact:\n  - \"+32% accuracy\"\n---\nHello");
    expect(data).toEqual({ title: "X", featured: true, order: 2, date: "2025-01", stack: ["A", "B"], impact: ["+32% accuracy"] });
    expect(body).toBe("Hello");
  });
  test("projects sort featured, then order, then newest", () => {
    const p = (title: string, featured: boolean, order: number, date: string) => ({ title, featured, order, date });
    const out = sortProjects([p("a", false, 2, "2024-01"), p("b", true, 5, "2020-01"), p("c", false, 1, "2023-01"), p("d", false, 1, "2025-01")]);
    expect(out.map((x) => x.title)).toEqual(["b", "d", "c", "a"]);
  });
  test("tool slugs normalise with aliases", () => {
    expect(toolSlug("Scikit-learn")).toBe("scikitlearn");
    expect(toolSlug("SingleStoreDB")).toBe("singlestore");
    expect(toolSlug("Hugging Face")).toBe("huggingface");
    expect(toolSlug("Node.js")).toBe("nodejs");
    expect(toolSlug("C++")).toBe("cplusplus");
  });
  test("unknown tools go to More tools; Pinecone is a data tool", () => {
    expect(categoryOf("Pinecone")).toBe("Data & Vector DBs");
    expect(groupTools(["Redis", "Kafka"])).toEqual([{ group: "Data & Vector DBs", items: ["Redis"] }, { group: "More tools", items: ["Kafka"] }]);
  });
  test("tool list unions stacks, extras and known blog tags", () => {
    expect(collectTools([["Redis", "Kafka"]], ["redis", "Git"], [["Supabase", "Agents"]])).toEqual(["Redis", "Kafka", "Git", "Supabase"]);
  });
  test("Simple Icons-backed blog tags join the tool list without topics", () => {
    expect(hasSimpleIcon("Qdrant")).toBe(true);
    expect(collectTools([], [], [["Qdrant", "Agents"]])).toEqual(["Qdrant"]);
  });
  test("blog cards separate tools from conceptual topics", () => {
    expect(splitPostTags(["LangGraph", "Python", "Agents", "RAG", "Qdrant"])).toEqual({
      tools: ["LangGraph", "Python", "Qdrant"],
      topics: ["Agents", "RAG"],
    });
  });
  test("blog filtering matches one tag without returning other posts", () => {
    const posts = [{ tags: ["Redis", "RAG"] }, { tags: ["LangGraph", "Agents"] }];
    expect(filterPostsByTag(posts, "RAG")).toEqual([{ tags: ["Redis", "RAG"] }]);
    expect(filterPostsByTag(posts, "")).toHaveLength(2);
  });
  test("current tools use bundled SVG paths", () => {
    expect(bundledToolIcon("Python")?.path.length).toBeGreaterThan(20);
    expect(bundledToolIcon("Redis")?.path.length).toBeGreaterThan(20);
  });
  test("impact row only keeps real numbers", () => {
    expect(numericImpact(["Gap analysis", "+15% conversion"])).toEqual(["+15% conversion"]);
  });
});

import { cleanBody, mergePosts, parsePost } from "../lib/postParser";
describe("remote blog posts", () => {
  const base = "https://raw.githubusercontent.com/o/r/main/posts/";
  const raw = "---\ntitle: How RAG Works\nmeta_description: Short\nkeywords: RAG, Python, Redis, LLM, Agents, Extra\ncover_image: images/c.png\n---\n# How RAG Works\n\n![cover](images/c.png)\n\n*Hook*\nText 【source: https://a.com】 and 【source: https://b.com】 again 【source: https://a.com】\n\n![x](images/x.png)";
  const post = parsePost("2026-12-03-how-rag-works.md", raw, base);
  test("maps agent frontmatter and takes the date from the filename", () => {
    expect(post.slug).toBe("2026-12-03-how-rag-works");
    expect(post.date).toBe("2026-12-03");
    expect(post.summary).toBe("Short");
    expect(post.tags).toEqual(["RAG", "Python", "Redis", "LLM", "Agents"]);
    expect(post.cover).toBe(base + "images/c.png");
  });
  test("body drops duplicate title, cover and label lines; resolves images", () => {
    expect(post.body).not.toContain("# How RAG Works");
    expect(post.body).not.toContain("images/c.png");
    expect(post.body).not.toContain("*Hook*");
    expect(post.body).toContain(`![x](${base}images/x.png)`);
  });
  test("citations reuse numbers and add a Sources list", () => {
    expect(post.body.match(/\[\\\[1\\\]\]\(https:\/\/a\.com/g)).toHaveLength(2);
    expect(post.body).toContain("[\\[2\\]](https://b.com");
    expect(post.body).toContain("## Sources\n\n1. <https://a.com>\n2. <https://b.com>");
    expect(cleanBody("plain", { title: "t", cover: "", base })).toBe("plain");
  });
  test("merge keeps one copy per slug, newest first", () => {
    const p = (slug: string, date: string) => ({ slug, date, title: slug, summary: "", tags: [], cover: "", body: "" });
    expect(mergePosts([p("a", "2026-01-01"), p("b", "2026-03-01")], [p("a", "2026-02-01")]).map((x) => x.date)).toEqual(["2026-03-01", "2026-02-01"]);
  });
});
