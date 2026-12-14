import { useEffect } from "react";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useBlogPosts } from "@/hooks/useBlogPosts";
import { readMinutes } from "@/lib/contentUtils";
import { formatPostDate } from "@/lib/duration";
import { SiteShell } from "@/components/SiteShell";
import { PostTags } from "@/components/PostTags";
import { PostCover } from "@/components/PostCard";
import { PostMarkdown } from "@/components/PostMarkdown";
import { PostsError } from "@/components/BlogStates";

export const Route = createFileRoute("/blog/$slug")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Writing — Prathamesh" },
      {
        name: "description",
        content: "Notes on agents, RAG and production ML by Prathamesh.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PostPage,
  notFoundComponent: PostNotFound,
  errorComponent: PostError,
});

function PostPage() {
  const { slug } = Route.useParams();
  const { posts, status, retry } = useBlogPosts();
  const post = posts.find((p) => p.slug === slug);
  useEffect(() => {
    if (post) document.title = `${post.title} — Prathamesh`;
  }, [post]);

  if (!post) {
    if (status === "ready") return <NotFoundView />;
    return (
      <SiteShell>
        <div className="mx-auto max-w-2xl px-6 pb-28">
          {status === "error" ? (
            <PostsError onRetry={retry} />
          ) : (
            <div aria-hidden className="animate-pulse space-y-5">
              <div className="h-3 w-40 rounded bg-muted" />
              <div className="h-12 w-full rounded bg-muted" />
              <div className="aspect-video w-full rounded-lg bg-muted" />
            </div>
          )}
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <article className="mx-auto max-w-2xl px-6 pb-28">
        <Link
          to="/blog"
          className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase hover:text-foreground"
        >
          ← All writing
        </Link>
        <p className="eyebrow mt-10">
          {formatPostDate(post.date)} · {readMinutes(post.body)} min read
        </p>
        <h1 className="mt-4 text-4xl leading-tight tracking-tight md:text-6xl">{post.title}</h1>
        <p className="mt-4 text-sm italic text-muted-foreground">
          This article was researched and drafted with AI assistance, then reviewed before
          publishing.
        </p>
        <div className="mt-6">
          <PostTags tags={post.tags} />
        </div>
        <div className="mt-10">
          <PostCover post={post} eager />
        </div>
        <div className="mt-12">
          <PostMarkdown body={post.body} />
        </div>
      </article>
    </SiteShell>
  );
}

function PostNotFound() {
  return <NotFoundView />;
}

function NotFoundView() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl px-6 pb-28">
        <h1 className="text-4xl tracking-tight">Post not found</h1>
        <Link to="/blog" className="mt-6 inline-block text-primary underline">
          Back to writing
        </Link>
      </div>
    </SiteShell>
  );
}

function PostError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-2xl px-6 py-28">
      <h1 className="text-3xl">Something went wrong</h1>
      <p className="mt-3 text-muted-foreground">
        {error instanceof Error ? error.message : "Unknown error"}
      </p>
      <button
        className="mt-6 rounded-full bg-primary px-5 py-2 text-sm text-primary-foreground"
        onClick={() => {
          router.invalidate();
          reset();
        }}
      >
        Try again
      </button>
    </div>
  );
}
