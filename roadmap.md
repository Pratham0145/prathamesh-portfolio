# Final polish

- [x] Faster zero-gravity floating logos with occasional direction changes
- [x] Eliminate hydration warnings on home and blog pages
- [x] Bundle current Simple Icons locally with CDN and text fallbacks
- [x] Separate blog tools/topics and add clickable tag filtering
- [x] Richer seeded project covers and tidy three-edge card stack
- [x] Include Simple Icons-backed blog tools in skills and floating logos
- [x] Update README templates, tests, and verify desktop/mobile/reduced motion

# Two small fixes

- [x] Add top-10 blog tags with expandable more/fewer controls and keep the active tag visible
- [x] Identify and fix the exact server/client attribute mismatch, then verify clean consoles on / and /blog

# Pipeline, case studies and proof demo

- [x] Four-station pipeline scene (Input, Retrieval, Model, Guardrails) pinned on scroll
- [x] `scene` frontmatter key on every project and the five-instrument registry
- [x] Case studies: camera pull-back, labelled instruments, hover title, click opens the project card; card grid on mobile
- [x] "Try to break it" simulation with blocked and passing runs and a mock trace

# The Pipeline: immersive dark home

- [x] Phase 1: dark home, fixed 3D canvas, camera path on scroll, smooth scrolling, hero particles condensing into the sphere, loader, four-tick progress rail
- [x] Phase 2: the four stations (Data rails, Model sphere with rings, Guardrails gate, Product panel) with editable copy in portfolio.json "pipeline"
- [x] Station copy removed with the stations (space reset)
- [x] Phase 3 (re-fit): case-study circle and "Try to break it" demo moved onto the scroll journey; older pinned stage removed
- [x] Phase 4: particle counts adapt to the device, still poster image for reduced motion / no WebGL, skip links, headings in order, share image, phone text below the 3D object, trace no longer shifts the text, lint at 0 errors, 3D bundle measured (lazy chunk about 281 kB gzipped)
- [x] About statement removed (space reset)

# Agents story (prompts A, B, D, C)

- [x] Prompt A: only "Prathamesh" shown, hero quotes from profile.thought, statement moved to About, four layer hues (teal, violet, amber, green) across scene, sky, labels and rail, RAG project removed, share image and still pictures retaken
- [x] Prompt B: story rewritten around agents (understand prism, orchestrate agent graph, act tool hub, verify gate) and the ticket simulation with fictitious data
- [x] Prompt D: projects rework (five featured, collapsed "Earlier ML work", empty Labs, hub/ledger/platform scenes)
- [x] TODO text removed from the three new project files; the impact-stats row is no longer shown (space reset)
- [x] Prompt C step 1: Agent Core (glowing core, five agent nodes in the layer hues, flowing-dash edges) replaces the sphere hero
- [x] Prompt C step 2: GPU particle morph on scroll (cloud -> core -> agent graph); the hero is taller and the camera holds while it morphs
- [x] Prompt C step 3: request packets along the edges (routed, branched, failed check, retry, delivered to a product panel), "Send a request" button with a short trace, gentle cursor repulsion on desktop, share image and still pictures retaken

# Space (new brief)

- [x] Prompt 1: reset to the space — stations, both demos, request packets, pipeline data, TODO/placeholder text, About statement, impact-stats row, Earlier/Labs sections removed; hero shows only name, role and three quotes; starfield, nebula clouds, dust and a whole-page camera flight; particle cloud condensing into a glowing core kept as the opening object; still pictures and share image retaken
- [x] Prompt 2: company nebula (raymarched cloud in the brand hue the camera flies into, with company, role, location and computed experience as HTML text) and skills as floating logos in the scene (three depth layers, tinted by category, name on hover on desktop, fewer on phones)
- [x] Prompt 3a: instrument circle replaced by one detailed procedural model per project at its own stop (AI-enabled CRM hub with ticket cards and chat bubbles, Market Pulse radar dish over competitor cards, Universal Product Creation agents assembling a block), each with title, subtitle and stack as HTML text in its layer hue and a button that opens its card
- [x] Prompt 3b: models and stops for Telecom billing reconciliation (three record streams into a ledger with a balance, flagged anomaly pulse, no client name) and Self-hosted LLM platform (server rack wired to n8n, Langfuse and Firecrawl nodes); five stops in order, only one model in sight at a time (tested)

# Refinements (11 Dec 2026)

- [x] Billing model 1.6x, brighter streams and ledger, clear alert pulse
- [x] One stop text at a time: each fades out fully before the next fades in
- [x] Skills constellation stop (clusters by category, names as text, hidden list) replaces skill tiles and pill strip
- [x] Stacked project cards removed; "View details" opens a detail panel
- [x] Flight order: Hero, Company, Projects 1 to 5, Skills, Contact; duplicate footer text removed
- [x] About, Experience and Services removed; Writing stays only with real posts; menus are Home, Company, Projects, Skills, Writing, Contact

# Rail, skip link and checks (11 Dec 2026)

- [x] Progress rail with a clickable marker per stop (Hero, Company, five projects, Skills, Contact)
- [x] "Skip the animation" link (still version, remembered; "Play the animation" brings it back)
- [x] Verify reduced motion, no WebGL, phone lite mode, text contrast over the scene, lint and tests; report the 3D bundle size (lazy 3D chunk about 290 kB gzipped)

# Final polish (11 Dec 2026)

- [x] Skills: logos about 2x larger, groups fill the view, a name under each logo on desktop, hidden list kept
- [x] Pacing: skills stop straight after the last project, stop screens overlap; at most half a screen without text (tested)
- [x] Hero: larger core; quote lines stay fully readable until they fade out
- [x] Curated skills: 42 skills in six categories from skills.json only, custom icons and logo files restored, sharper 3D logo atlas, "View all skills" panel

# Rendering quality (12 Dec 2026)

- [x] 4x anti-aliasing (off in lite mode); desktop draws at up to 2x, lowered step by step when the frame rate drops
- [x] Lighting: code-built environment light, key light, rim light, ACES tone mapping, soft contact shadows
- [x] Glossy reflective grid floor that fades out, under the opening core and each project model (3D chunk about 315 kB gzipped)

# More projects

- [x] Add collapsed earlier/personal cards after Skills, conditional navigation, and shared detail panels without new flight stops
- [x] Test project eligibility and filters; verify desktop/mobile interactions; pass lint and tests
