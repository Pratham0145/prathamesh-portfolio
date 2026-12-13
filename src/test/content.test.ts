/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { parseFrontmatter } from "../lib/frontmatter";
import { toolSlug } from "../lib/toolAliases";
import { filterPostsByTag, numericImpact, sortProjects, splitPostTags } from "../lib/contentUtils";
import { bundledToolIcon, hasSimpleIcon } from "../lib/toolIcons";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { CATEGORY_ORDER, categoryOf } from "../lib/toolCategories";
import { LOGO_GROUPS, SKILLS, SKILL_GROUPS } from "../lib/skills";
import { hasRealLogo, toolLogo } from "../lib/toolLogo";

describe("content", () => {
  test("frontmatter parses scalars and lists", () => {
    const { data, body } = parseFrontmatter(
      '---\ntitle: X\nfeatured: true\norder: 2\ndate: 2025-01\nstack: [A, B]\nimpact:\n  - "+32% accuracy"\n---\nHello',
    );
    expect(data).toEqual({
      title: "X",
      featured: true,
      order: 2,
      date: "2025-01",
      stack: ["A", "B"],
      impact: ["+32% accuracy"],
    });
    expect(body).toBe("Hello");
  });
  test("projects sort featured, then order, then newest", () => {
    const p = (title: string, featured: boolean, order: number, date: string) => ({
      title,
      featured,
      order,
      date,
    });
    const out = sortProjects([
      p("a", false, 2, "2024-01"),
      p("b", true, 5, "2020-01"),
      p("c", false, 1, "2023-01"),
      p("d", false, 1, "2025-01"),
    ]);
    expect(out.map((x) => x.title)).toEqual(["b", "d", "c", "a"]);
  });
  test("tool slugs normalise with aliases", () => {
    expect(toolSlug("Scikit-learn")).toBe("scikitlearn");
    expect(toolSlug("SingleStoreDB")).toBe("singlestore");
    expect(toolSlug("Hugging Face")).toBe("huggingface");
    expect(toolSlug("Node.js")).toBe("nodejs");
    expect(toolSlug("C++")).toBe("cplusplus");
  });
  test("Simple Icons-backed blog tags count as tools", () => {
    expect(hasSimpleIcon("Qdrant")).toBe(true);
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
describe("curated skills", () => {
  const WANTED: Record<string, string[]> = {
    "LLM & Agents": [
      "LangGraph",
      "LangChain",
      "LlamaIndex",
      "Hugging Face",
      "Transformers",
      "RAG",
      "Firecrawl",
      "Playwright",
    ],
    "ML & Deep Learning": [
      "PyTorch",
      "TensorFlow",
      "Scikit-learn",
      "LSTM",
      "Pandas",
      "NumPy",
      "Matplotlib",
    ],
    "Data & Storage": ["Redis", "SingleStoreDB", "Pinecone", "Supabase", "MySQL", "PostgreSQL"],
    "Backend & Web": ["Python", "FastAPI", "Flask", "Streamlit", "React", "HTML", "CSS"],
    "Automation & Tools": ["n8n", "Make.com", "Sim.ai", "Airflow", "Metabase", "Superset"],
    "Cloud & DevOps": [
      "Docker",
      "Git",
      "GitHub Actions",
      "Linux",
      "AWS",
      "GCP",
      "MLflow",
      "Langfuse",
    ],
  };
  test("the list is exactly the 42 skills of skills.json, in six categories", () => {
    expect(SKILLS).toHaveLength(42);
    expect(Object.fromEntries(SKILL_GROUPS.map((g) => [g.group, g.items]))).toEqual(WANTED);
    expect(CATEGORY_ORDER).toEqual(Object.keys(WANTED));
    // Tools that only appear in a project stack are not skills.
    expect(SKILLS).not.toContain("Groq");
    expect(SKILLS).not.toContain("XGBoost");
    expect(categoryOf("Groq")).toBeUndefined();
  });
  test("the old aliases are back", () => {
    expect(toolSlug("Transformers")).toBe("huggingface");
    expect(toolSlug("Superset")).toBe("apachesuperset");
    expect(toolSlug("Make.com")).toBe("make");
    expect(toolSlug("Postgres")).toBe("postgresql");
    expect(toolSlug("GitHub Actions")).toBe("githubactions");
    expect(toolSlug("GCP")).toBe("googlecloud");
    expect(toolSlug("HTML")).toBe("html5");
    expect(toolSlug("CSS")).toBe("css");
  });
  test("logo order: bundled Simple Icon, custom icon or file, CDN, text badge", () => {
    expect(toolLogo("Python").kind).toBe("path");
    for (const name of [
      "LlamaIndex",
      "Firecrawl",
      "Playwright",
      "Pinecone",
      "AWS",
      "RAG",
      "LSTM",
    ]) {
      expect(toolLogo(name).kind).toBe("path");
    }
    expect(toolLogo("RAG")).toMatchObject({ evenodd: true });
    expect(toolLogo("Matplotlib")).toEqual({
      kind: "file",
      src: "/logos/matplotlib.svg",
      whiteBase: true,
    });
    expect(toolLogo("Qdrant")).toEqual({ kind: "cdn", slug: "qdrant" });
    expect(toolLogo("Sim.ai")).toEqual({ kind: "badge" });
  });
  test("Langfuse uses its own file and never asks the Simple Icons CDN", () => {
    expect(toolSlug("Langfuse")).toBeNull();
    expect(toolLogo("Langfuse")).toEqual({
      kind: "file",
      src: "/logos/langfuse.svg",
      whiteBase: false,
    });
    expect(existsSync(join(import.meta.dir, "../../public/logos/langfuse.svg"))).toBe(true);
    expect(existsSync(join(import.meta.dir, "../../public/logos/matplotlib.svg"))).toBe(true);
  });
  test("the 3D field draws every skill except those without a real logo", () => {
    const drawn = LOGO_GROUPS.flatMap((g) => g.items);
    expect(SKILLS.filter((name) => !drawn.includes(name))).toEqual(["Sim.ai"]);
    expect(LOGO_GROUPS).toHaveLength(6);
    for (const g of LOGO_GROUPS) expect(g.items.length).toBeGreaterThan(0);
    expect(drawn.every(hasRealLogo)).toBe(true);
  });
});

describe("remote blog posts", () => {
  const base = "https://raw.githubusercontent.com/o/r/main/posts/";
  const raw =
    "---\ntitle: How RAG Works\nmeta_description: Short\nkeywords: RAG, Python, Redis, LLM, Agents, Extra\ncover_image: images/c.png\n---\n# How RAG Works\n\n![cover](images/c.png)\n\n*Hook*\nText 【source: https://a.com】 and 【source: https://b.com】 again 【source: https://a.com】\n\n![x](images/x.png)";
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
    const p = (slug: string, date: string) => ({
      slug,
      date,
      title: slug,
      summary: "",
      tags: [],
      cover: "",
      body: "",
    });
    expect(
      mergePosts([p("a", "2026-01-01"), p("b", "2026-03-01")], [p("a", "2026-02-01")]).map(
        (x) => x.date,
      ),
    ).toEqual(["2026-03-01", "2026-02-01"]);
  });
});
