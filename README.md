# Prathamesh Patil — Portfolio

A portfolio for **Prathamesh Patil**, AI/ML Engineer. Warm "paper" theme, a
faint neural-network figure behind the page, Markdown-driven projects and blog
posts, an auto-built tool list with real logos, and a custom ink cursor.

## Stack

- [TanStack Start](https://tanstack.com/start) (React 19 + Vite) — file-based routing, SSR
- Tailwind CSS v4 (theme tokens in `src/styles.css`)
- shadcn/ui primitives + Radix
- React Three Fiber + drei for the background 3D object
- `simple-icons` data + `https://cdn.simpleicons.org` for skill logos
- `react-markdown` + `remark-gfm` for project and post bodies
- TanStack Query for data loading

## Run it

```bash
bun install        # or: npm install
bun run dev        # or: npm run dev  -> http://localhost:8080
```

Other scripts:

| Command           | What it does                       |
| ----------------- | ---------------------------------- |
| `bun run build`   | Production build                   |
| `bun run preview` | Serve the production build locally |
| `bun run lint`    | ESLint                             |
| `bun run format`  | Prettier                           |
| `bun test`        | Unit tests (`src/test`)            |

## Pages

| URL            | Route file                  |
| -------------- | --------------------------- |
| `/`            | `src/routes/index.tsx`      |
| `/blog`        | `src/routes/blog.index.tsx` |
| `/blog/<slug>` | `src/routes/blog.$slug.tsx` |

`src/routeTree.gen.ts` is generated — never edit it by hand.

## Where content lives

| Source                      | What it drives                                                                                                                                                                                  |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/data/portfolio.json`   | `profile` (name, tagline, role, bio, socials, `careerStart`, `resume`), `thoughts` (pull quotes), `services` (focus areas), `impactStats` (kept as data; not shown at the moment), `experience` |
| `src/content/projects/*.md` | One file per project — appears on the home page with no code change                                                                                                                             |
| `src/content/blog/*.md`     | Posts you add by hand — merged with the posts read live from the blog repo (see "How blog posts get here")                                                                                      |
| `src/content/skills.json`   | The curated skills list, grouped by category                                                                                                                                                    |

Types for all of it: `src/types/portfolio.ts`.

## Sections

| Section                  | Component                                                   |
| ------------------------ | ----------------------------------------------------------- |
| Navigation               | `src/components/Navbar.tsx`                                 |
| Hero                     | `src/components/HeroSection.tsx`                            |
| Company                  | `src/components/space/CompanySection.tsx`                   |
| Projects                 | `src/components/space/ProjectStops.tsx`, `ProjectPanel.tsx` |
| Project card             | `src/components/ProjectCard.tsx`                            |
| Project art              | `src/components/ProjectCover.tsx` + `ProjectCover.auto.tsx` |
| Skills                   | `src/components/space/SkillsStop.tsx`                       |
| Latest writing           | `src/components/LatestWriting.tsx` + `PostCard.tsx`         |
| Post tags (Tools/Topics) | `src/components/PostTags.tsx`                               |
| Post body renderer       | `src/components/PostMarkdown.tsx`                           |
| Loading / error states   | `src/components/BlogStates.tsx`                             |
| Contact                  | `src/components/ContactSection.tsx`                         |
| Footer                   | `src/components/Footer.tsx`                                 |

Background / motion / chrome:

| Piece                   | Component                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| Faint neural sphere     | `src/components/BackgroundModel.tsx` + `ModelCanvas.tsx`                                    |
| Drifting logos          | `src/components/space/SkillField.tsx` (home), `src/components/FloatingLogos.tsx` (blog)     |
| Skills constellation    | `src/components/space/SkillsStop.tsx` + `SkillField.tsx`, layout in `src/lib/skillField.ts` |
| Scroll progress         | `src/components/ScrollProgress.tsx`                                                         |
| Fade-in on scroll       | `src/components/Reveal.tsx`                                                                 |
| Ink cursor (dot + ring) | `src/components/CustomCursor.tsx`                                                           |
| Shared page chrome      | `src/components/SiteShell.tsx`                                                              |
| Live experience counter | `src/components/Duration.tsx`                                                               |

Blog data (how posts arrive and get parsed):

| Piece                      | Module                      |
| -------------------------- | --------------------------- |
| Repo / branch / folder     | `src/lib/blogSource.ts`     |
| GitHub listing + raw files | `src/lib/remotePosts.ts`    |
| Markdown → post            | `src/lib/postParser.ts`     |
| Cache + merge hook         | `src/hooks/useBlogPosts.ts` |
| Tag ranking for the filter | `src/lib/blogTags.ts`       |

## The background figure

The faint shape behind the page is generated in code — a wireframe
neural-network sphere (nodes + thin lines) built by
`src/components/ModelCanvas.tsx`. It sits off-center to the right so it never
crosses the text, is desktop-only, lazy loaded, paused when the tab is hidden,
and disabled for `prefers-reduced-motion`. Its colors come from the theme
tokens in `src/styles.css`.

`public/model.glb` (the original glTF figure) is kept in the repo but unused.

## How to add a project / blog post / tool

Add content with the templates below. The icon bundle refreshes automatically
before development and production builds; run `bun run icons` to refresh it
immediately while the dev server is already running.

**Project** → `src/content/projects/my-project.md` (file name becomes its id):

```md
---
title: My Project
subtitle: One-line summary
date: 2025-06
role: Engineer
featured: false
order: 10
stack:
  - LangGraph
  - Pinecone
impact:
  - "+25% accuracy"
link: https://example.com
github: https://github.com/you/repo
image: /images/my-project.png
scene: orb
---

What it does and why it mattered. Markdown works here.
```

`scene` is optional: `tower`, `radar`, `graph`, `ribbon`, `hub`, `ledger`, `platform` or `orb` (the default). `hub`, `radar`, `graph`, `ledger` and `platform` have a detailed 3D model, so those projects get a stop of their own on the home page flight (five stops in all); the others show in the project list only. Add `group: earlier` (or `group: labs`) to keep a project file without showing it: only projects without a group appear on the home page; their tools still count towards the skills list.

Projects sort by `featured`, then `order`, then `date` (newest first). For a
custom image, put it at `public/images/my-project.png` and use the `image` path
shown above. `image` takes priority over a hand-drawn `cover` key; omit both to
get a seeded paper illustration from the title and tool logos. The impact row
only shows lines that contain a number. An empty `link` shows an
"Internal / confidential" label instead of a button.

**Blog post** → `src/content/blog/my-post.md` (file name becomes the URL
`/blog/my-post`):

```md
---
title: My post title
date: 2025-07
summary: One or two sentences shown on the list.
tags: [LangGraph, Agents]
cover: /my-cover.png
---

Your post in Markdown — headings, lists, tables and code blocks are supported.
```

Known products appear under **Tools** with a logo; conceptual tags such as
`Agents` and `RAG` appear under **Topics**. Visitors can click any tag to filter
`/blog`. The Writing page lists the 10 most frequent tags first (ties
alphabetical) with a "+ More tags" / "Show fewer" toggle, and keeps the tag a
visitor arrived with visible even if it ranks outside the top 10 — the ranking
lives in `src/lib/blogTags.ts`.

**Skill** → edit `src/content/skills.json`, the only source of the skills list
(project stacks and blog tags do not add to it):

```json
{
  "groups": [{ "group": "LLM & Agents", "items": ["LangGraph", "LangChain"] }]
}
```

Each group is a category of the Skills constellation and of the "View all
skills" panel, in file order, each with its own hue (`SKILL_TOKENS` in
`src/lib/layers.ts`). A logo is looked up in this order: bundled Simple Icon,
custom icon (`src/lib/customIcons.ts`) or file in `public/logos/`
(`src/lib/customLogos.ts`), Simple Icons CDN, two-letter badge. Only skills
with a bundled or custom logo float in the 3D scene. Add a slug
fix in `src/lib/toolAliases.ts` if its logo name differs. Current tool paths are
bundled from the `simple-icons` package into `src/lib/toolIcons.ts`; new tools
fall back to `https://cdn.simpleicons.org/<slug>`, then to a two-letter badge if
no official logo exists.

## Notes

- Fonts are loaded from a `<link>` in `src/routes/__root.tsx` (Tailwind v4
  resolves CSS `@import` from the filesystem, so remote fonts can't be
  imported in `src/styles.css`).
- Page metadata (title, description, Open Graph) is set in the `head()` of
  each route.
- Experience length is computed from ISO start dates by `src/lib/duration.ts`
  (`bun test src/test`).
- Everything animated is disabled or stilled under
  `prefers-reduced-motion`; the 3D object and the ink cursor are desktop-only.
- `bunfig.toml` keeps a 24-hour supply-chain guard on new package versions.

## How blog posts get here

The blog-writer agent writes Markdown files to the `posts/` folder of
[Pratham0145/blog-writer-agent](https://github.com/Pratham0145/blog-writer-agent).
The site reads that folder live in the browser — no rebuild, no copying. New
posts usually show within about 5 minutes (GitHub's file cache), and a visitor
who already opened the blog sees them after their 10-minute local cache expires.
Change the repo, branch or folder in `src/lib/blogSource.ts`. Posts dropped into
`src/content/blog/` by hand still work and are merged into the same list.

## Share image and still posters

`src/assets/og-home.jpg.asset.json` is the 1200x630 share image for the home page (set in `src/routes/index.tsx`), and
`src/assets/space-poster-{wide,tall}.jpg.asset.json` are the still pictures shown instead of the 3D scene for reduced
motion or devices without WebGL. All three are screenshots of the live hero (script idea: hide everything but the poster and canvas for the two stills). After changing the hero or its 3D scene,
retake them and upload the new files with `lovable-assets create`, keeping the same pointer names.

Skip links (`src/components/SkipLink.tsx`) appear on keyboard focus: "Skip to content" on every page, plus "Skip the
intro" on the home page. Particle counts scale per device in `src/lib/sceneQuality.ts`.
