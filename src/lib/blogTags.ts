export const BLOG_TAG_LIMIT = 10;

const compareAlphabetically = (a: string, b: string) => {
  const left = a.toLowerCase();
  const right = b.toLowerCase();
  if (left < right) return -1;
  if (left > right) return 1;
  return a < b ? -1 : a > b ? 1 : 0;
};

/** Rank every tag by post count, with deterministic alphabetical tie-breaking. */
export function rankBlogTags(posts: Array<{ tags: string[] }>) {
  const counts = new Map<string, number>();
  posts.forEach((post) => {
    new Set(post.tags).forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1));
  });
  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || compareAlphabetically(a.tag, b.tag));
}

/** Keep the active tag in the collapsed list, even when it ranks outside the limit. */
export function visibleBlogTags(
  rankedTags: Array<{ tag: string; count: number }>,
  activeTag: string,
  expanded: boolean,
  limit = BLOG_TAG_LIMIT,
) {
  if (expanded) return rankedTags;
  const visible = rankedTags.slice(0, limit);
  const active = rankedTags.find(({ tag }) => tag === activeTag);
  if (active && !visible.some(({ tag }) => tag === active.tag)) visible.push(active);
  return visible;
}
