import type { SitemapEntry } from "./sitemap";

/** A post date becomes lastmod only when it is a real calendar date (YYYY-MM-DD). */
export function postLastmod(date: string): string | undefined {
  const day = date.match(/^(\d{4})-(\d{2})-(\d{2})/)?.[0];
  return day && !Number.isNaN(Date.parse(day)) ? day : undefined;
}

/** The blog list (dated by its newest post) followed by one entry per post, given each post's path. */
export function blogSitemapEntries(
  blogPath: string,
  posts: readonly { path: string; date: string }[],
): SitemapEntry[] {
  const withDate = (path: string, lastmod: string | undefined): SitemapEntry =>
    lastmod ? { path, lastmod } : { path };
  const dates = posts.map((post) => postLastmod(post.date)).filter((d): d is string => !!d);
  return [
    withDate(blogPath, dates.sort().at(-1)),
    ...posts.map((post) => withDate(post.path, postLastmod(post.date))),
  ];
}
