<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Project rules
- Profile, experience, services, stats and thoughts live in src/data/portfolio.json; projects and blog posts are Markdown files in src/content/{projects,blog}/*.md loaded via import.meta.glob in src/lib/content.ts with the browser-safe parser in src/lib/frontmatter.ts. Why: adding a file adds content with no code change.
- The tool list is derived (project stacks + src/content/skills.json + blog tags with an official Simple Icons match) and drives skills tiles, marquee and floating logos; categories in src/lib/toolCategories.ts (unknown → "More tools"), logo slugs in src/lib/toolAliases.ts. Why: one source for every tool display.
- Experience length is computed at render from ISO start dates via src/lib/duration.ts, never hardcoded. Why: stays current. Tests: `bun test src/test`.
- Theme is "paper": colors only via semantic tokens in src/styles.css; one muted accent (--primary). Why: consistent editorial look.
- Skill logos use current tool paths bundled from simple-icons into src/lib/toolIcons.ts by `bun run icons` (also runs before dev/build), then https://cdn.simpleicons.org/<slug>, then a two-letter text badge; grayscale by default and brand color on hover. Known-missing slugs map to null in toolAliases.ts to avoid 404s. Why: existing tools do not depend on the CDN, while new tools still work.
- Custom ink cursor (CustomCursor in __root.tsx) is desktop fine-pointer only, off for reduced motion, and keeps the system cursor over form fields and code. Project cards stack sticky on ≥768px with CSS scroll-driven animation plus a JS fallback in ProjectsSection.
- The background 3D object is procedural in ModelCanvas.tsx, off-center right, faint, lazy-loaded, desktop-only, off for reduced motion and paused when the tab is hidden; public/model.glb stays unused. Why: an abstract AI motif avoids the old photographer overlapping text.
- Blog posts are read live in the browser from the GitHub repo set in src/lib/blogSource.ts (GitHub API list, jsDelivr fallback, raw files), parsed by src/lib/postParser.ts, cached 10 min in localStorage, and merged with local src/content/blog posts via useBlogPosts. Why: the blog-writer agent publishes without a rebuild.
