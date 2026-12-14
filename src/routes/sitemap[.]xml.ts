import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import {
  isSitemapRouteIncluded,
  sitemapPathForLocation,
  sitemapStaticPaths,
  sitemapXML,
  type SitemapEntry,
} from "@/lib/sitemap";
import { blogSitemapEntries } from "@/lib/sitemapPosts";
import { localPosts } from "@/lib/content";
import { mergePosts } from "@/lib/postParser";
import { fetchRemotePosts } from "@/lib/remotePosts";
import { SITE_URL } from "@/lib/site";

const POST_ROUTE = "/blog/$slug";
const BLOG_PATH = "/blog";

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const router = await getRouterInstance();
        let entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));

        if (isSitemapRouteIncluded(router.routesById[POST_ROUTE])) {
          // The same posts the blog pages read: the blog repo merged with local Markdown files.
          let posts;
          try {
            posts = mergePosts(await fetchRemotePosts(true), localPosts);
          } catch (error) {
            console.error("sitemap: blog posts could not be read", error);
            // A partial list would tell crawlers the missing posts are gone.
            return new Response("Sitemap temporarily unavailable", {
              status: 503,
              headers: { "Cache-Control": "no-store", "Retry-After": "600" },
            });
          }
          const postPaths = posts.flatMap((post) => {
            const location = router.buildLocation({
              to: POST_ROUTE,
              params: { slug: post.slug },
              search: () => ({}),
              hash: "",
            });
            const path = sitemapPathForLocation(router, location, POST_ROUTE);
            return path ? [{ path, date: post.date }] : [];
          });
          const blog = blogSitemapEntries(BLOG_PATH, postPaths);
          entries = [...entries.filter((entry) => entry.path !== BLOG_PATH), ...blog];
        }

        if (entries.length === 0) {
          return new Response(
            'No pages are included in this sitemap. Check route decisions and ancestor exclusions. Setting "exclude-subtree" on the root excludes the entire site.',
            { status: 404, headers: { "Cache-Control": "no-store" } },
          );
        }
        return new Response(sitemapXML(SITE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
