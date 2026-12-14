import { describe, expect, test } from "bun:test";
import { sitemapXML } from "@/lib/sitemap";
import { blogSitemapEntries, postLastmod } from "@/lib/sitemapPosts";

describe("sitemap", () => {
  test("lastmod is used only when the post date is known", () => {
    expect(postLastmod("2026-12-03")).toBe("2026-12-03");
    expect(postLastmod("2026-12-03T10:00:00Z")).toBe("2026-12-03");
    expect(postLastmod("")).toBeUndefined();
    expect(postLastmod("last week")).toBeUndefined();
  });
  test("lists /blog and every post page, each post with its own date", () => {
    const entries = blogSitemapEntries("/blog", [
      { path: "/blog/2026-12-11-b", date: "2026-12-11" },
      { path: "/blog/2026-12-03-a", date: "2026-12-03" },
      { path: "/blog/undated", date: "" },
    ]);
    expect(entries).toEqual([
      { path: "/blog", lastmod: "2026-12-11" },
      { path: "/blog/2026-12-11-b", lastmod: "2026-12-11" },
      { path: "/blog/2026-12-03-a", lastmod: "2026-12-03" },
      { path: "/blog/undated" },
    ]);
    const xml = sitemapXML("https://example.com", [{ path: "/" }, ...entries]);
    expect(xml).toContain("<url><loc>https://example.com/</loc></url>");
    expect(xml).toContain(
      "<url><loc>https://example.com/blog/2026-12-03-a</loc><lastmod>2026-12-03</lastmod></url>",
    );
    expect(xml).toContain("<url><loc>https://example.com/blog/undated</loc></url>");
  });
});
