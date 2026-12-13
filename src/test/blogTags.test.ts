/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { rankBlogTags, visibleBlogTags } from "../lib/blogTags";

describe("blog tag navigation", () => {
  test("ranks tags by frequency across all posts", () => {
    const ranked = rankBlogTags([
      { tags: ["RAG", "Python"] },
      { tags: ["RAG", "Agents"] },
      { tags: ["RAG", "Python"] },
    ]);
    expect(ranked).toEqual([
      { tag: "RAG", count: 3 },
      { tag: "Python", count: 2 },
      { tag: "Agents", count: 1 },
    ]);
  });

  test("breaks equal-count ties alphabetically", () => {
    expect(rankBlogTags([{ tags: ["redis", "Agents", "Python"] }]).map(({ tag }) => tag)).toEqual([
      "Agents",
      "Python",
      "redis",
    ]);
  });

  test("collapsed navigation contains only the 10 most frequent tags", () => {
    const ranked = rankBlogTags([
      { tags: ["K", "J", "I", "H", "G", "F", "E", "D", "C", "B", "A"] },
    ]);
    expect(visibleBlogTags(ranked, "", false).map(({ tag }) => tag)).toEqual([
      "A",
      "B",
      "C",
      "D",
      "E",
      "F",
      "G",
      "H",
      "I",
      "J",
    ]);
  });

  test("expanded navigation contains every tag", () => {
    const ranked = rankBlogTags([{ tags: ["C", "B", "A"] }]);
    expect(visibleBlogTags(ranked, "", true).map(({ tag }) => tag)).toEqual(["A", "B", "C"]);
  });

  test("keeps an active tag visible when it ranks outside the top 10", () => {
    const ranked = rankBlogTags([
      { tags: ["K", "J", "I", "H", "G", "F", "E", "D", "C", "B"] },
      { tags: ["Rare"] },
    ]);
    const visible = visibleBlogTags(ranked, "Rare", false).map(({ tag }) => tag);
    expect(visible).toHaveLength(11);
    expect(visible).toContain("Rare");
    expect(visible).not.toContain("A");
  });
});
