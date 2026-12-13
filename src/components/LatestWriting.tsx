import { Link } from "@tanstack/react-router";
import { useBlogPosts } from "@/hooks/useBlogPosts";
import { Reveal } from "./Reveal";
import { PostCard } from "./PostCard";
import { PostSkeletons } from "./BlogStates";

export function LatestWriting() {
  const { posts, status } = useBlogPosts();
  if (!posts.length && status !== "loading") return null;
  return (
    <section id="writing" className="mx-auto max-w-6xl px-6 py-28">
      <Reveal>
        <p className="eyebrow mb-6">— Writing</p>
      </Reveal>
      <Reveal delay={80}>
        <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-4xl tracking-tight md:text-6xl">Latest writing</h2>
          <Link
            to="/blog"
            className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase hover:text-foreground"
          >
            All posts →
          </Link>
        </div>
      </Reveal>
      <div className="grid gap-6 md:grid-cols-3">
        {posts.length ? (
          posts.slice(0, 3).map((p, i) => (
            <Reveal key={p.slug} delay={i * 60}>
              <PostCard post={p} />
            </Reveal>
          ))
        ) : (
          <PostSkeletons />
        )}
      </div>
    </section>
  );
}
