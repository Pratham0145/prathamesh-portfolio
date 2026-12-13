import { Link } from "@tanstack/react-router";
import type { BlogPost } from "@/types/portfolio";
import { readMinutes, splitPostTags } from "@/lib/contentUtils";
import { formatPostDate } from "@/lib/duration";
import { PostTags } from "./PostTags";
import { AutoCover } from "./ProjectCover.auto";

export function PostCover({ post, eager = false }: { post: BlogPost; eager?: boolean }) {
  return post.cover ? (
    <img
      src={post.cover}
      alt={post.title}
      loading={eager ? "eager" : "lazy"}
      className="aspect-video w-full rounded-md border border-border bg-muted object-cover"
    />
  ) : (
    <AutoCover title={post.title} stack={splitPostTags(post.tags).tools} compact />
  );
}

export function PostCard({ post }: { post: BlogPost }) {
  return (
    <article className="group flex h-full flex-col rounded-lg border border-border bg-card p-6 shadow-paper transition hover:-translate-y-1 hover:shadow-paper-lift">
      <Link
        to="/blog/$slug"
        params={{ slug: post.slug }}
        data-cursor="Read"
        className="flex flex-1 flex-col"
      >
        <div className="mb-5">
          <PostCover post={post} />
        </div>
        <p className="eyebrow">
          {formatPostDate(post.date)} · {readMinutes(post.body)} min read
        </p>
        <h3 className="mt-3 text-2xl leading-snug tracking-tight text-foreground">{post.title}</h3>
        <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">{post.summary}</p>
      </Link>
      <div className="mt-5">
        <PostTags tags={post.tags} compact />
      </div>
    </article>
  );
}
