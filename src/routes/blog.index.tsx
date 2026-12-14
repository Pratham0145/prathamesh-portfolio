import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useBlogPosts } from "@/hooks/useBlogPosts";
import { rankBlogTags, visibleBlogTags } from "@/lib/blogTags";
import { PostSkeletons, PostsError } from "@/components/BlogStates";
import { filterPostsByTag, isBlogTool } from "@/lib/contentUtils";
import { SiteShell } from "@/components/SiteShell";
import { PostCard } from "@/components/PostCard";
import { SkillLogo } from "@/components/SkillLogo";

export const Route = createFileRoute("/blog/")({
  staticData: { sitemap: true },
  validateSearch: (search: Record<string, unknown>): { tag?: string } =>
    typeof search["tag"] === "string" ? { tag: search["tag"] } : {},
  head: () => ({
    meta: [
      { title: "Writing — Prathamesh" },
      {
        name: "description",
        content: "Notes on agents, RAG and production ML by Prathamesh.",
      },
      { property: "og:title", content: "Writing — Prathamesh" },
      { property: "og:description", content: "Notes on agents, RAG and production ML." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BlogIndex,
});

function BlogIndex() {
  const { tag = "" } = Route.useSearch();
  const { posts, status, retry } = useBlogPosts();
  const [showAllTags, setShowAllTags] = useState(false);
  const visiblePosts = filterPostsByTag(posts, tag);
  const rankedTags = rankBlogTags(posts);
  const visibleTags = visibleBlogTags(rankedTags, tag, showAllTags);
  const filterClass = (active: boolean) =>
    `group inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"}`;

  return (
    <SiteShell>
      <section className="mx-auto max-w-6xl px-6 pb-28">
        <p className="eyebrow mb-6">— Writing</p>
        <h1 className="mb-10 text-5xl tracking-tight md:text-7xl">Notes from the work</h1>
        {rankedTags.length > 0 && (
          <nav aria-label="Filter posts by tag" className="mb-12 flex flex-wrap gap-2">
            <Link
              to="/blog"
              search={{ tag: "" }}
              className={filterClass(!tag)}
              aria-current={!tag ? "page" : undefined}
            >
              All posts
            </Link>
            {visibleTags.map(({ tag: item }) => (
              <Link
                key={item}
                to="/blog"
                search={{ tag: item }}
                className={filterClass(tag === item)}
                aria-current={tag === item ? "page" : undefined}
              >
                {isBlogTool(item) && <SkillLogo name={item} className="h-3.5 w-3.5 text-[7px]" />}
                {item}
              </Link>
            ))}
            {rankedTags.length > 10 && (
              <button
                type="button"
                className="rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground transition hover:border-primary/50 hover:text-foreground"
                aria-expanded={showAllTags}
                onClick={() => setShowAllTags((expanded) => !expanded)}
              >
                {showAllTags ? "Show fewer" : "+ More tags"}
              </button>
            )}
          </nav>
        )}
        {status === "error" && !posts.length ? (
          <PostsError onRetry={retry} />
        ) : status === "loading" && !posts.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <PostSkeletons />
          </div>
        ) : visiblePosts.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visiblePosts.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">
            {tag ? `No posts tagged ${tag}.` : "No posts yet."}
          </p>
        )}
      </section>
    </SiteShell>
  );
}
