# src/lib rules

- /sitemap.xml is the server route src/routes/sitemap[.]xml.ts: static pages from each route's required staticData.sitemap (src/lib/sitemap.ts), blog posts from the same fetchRemotePosts + local merge the blog uses (strict: any failed read returns 503, never partial XML), origin from src/lib/site.ts; no public/sitemap.xml. Why: posts are published without a rebuild.
