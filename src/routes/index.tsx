import { useEffect, useMemo, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { usePortfolio } from "@/hooks/usePortfolio";
import { Navbar } from "@/components/Navbar";
import { ScrollProgress } from "@/components/ScrollProgress";
import { SpaceBackdrop } from "@/components/space/SpaceBackdrop";
import { Journey } from "@/components/space/Journey";
import { useJourney } from "@/hooks/useJourney";
import { useSceneMode } from "@/hooks/useSceneMode";
import { FloatingLogos } from "@/components/FloatingLogos";
import { ContactSection } from "@/components/ContactSection";
import { Footer } from "@/components/Footer";
import { LatestWriting } from "@/components/LatestWriting";
import { MoreProjects } from "@/components/MoreProjects";
import { SkipLink } from "@/components/SkipLink";
import { logoGroups, projects, projectGroups, tools, toolGroups } from "@/lib/content";
import { projectStops } from "@/lib/projectStops";
import { railStops } from "@/lib/rail";
import { scrollToY } from "@/lib/smoothScroll";
import { ProgressRail } from "@/components/space/ProgressRail";
import { getRequestOrigin } from "@/lib/origin.functions";
import shareImage from "@/assets/og-home.jpg.asset.json";
import { SITE_URL } from "@/lib/site";

const TITLE = "Prathamesh Patil | AI / ML Engineer: LangGraph Agents & LLM Systems, Bengaluru";
const DESCRIPTION =
  "Prathamesh Patil is an AI / ML engineer in Bengaluru building LangGraph multi-agent systems, LLM applications and AI platforms for telecom.";

const PERSON_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Prathamesh Patil",
  alternateName: "Prathamesh Mahaveer Patil",
  jobTitle: "AI / ML Engineer",
  url: SITE_URL,
  worksFor: { "@type": "Organization", name: "6D Technologies" },
  address: { "@type": "PostalAddress", addressLocality: "Bengaluru", addressCountry: "IN" },
  sameAs: [
    "https://github.com/Pratham0145",
    "https://www.linkedin.com/in/prathamesh-m-patil-810024229",
  ],
  knowsAbout: [
    "LLM agents",
    "LangGraph",
    "Generative AI",
    "Retrieval-Augmented Generation",
    "Recommendation systems",
    "Time-series forecasting",
  ],
};

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  validateSearch: (search: Record<string, unknown>): { moreProjectsFilter?: string } =>
    typeof search["moreProjectsFilter"] === "string"
      ? { moreProjectsFilter: search["moreProjectsFilter"] }
      : {},
  // The share image needs an absolute address; if the origin cannot be read, the tags are left out.
  loader: async () => {
    try {
      return { origin: await getRequestOrigin() };
    } catch {
      return { origin: null };
    }
  },
  head: ({ loaderData }) => {
    const image = loaderData?.origin ? `${loaderData.origin}${shareImage.url}` : null;
    return {
      meta: [
        { title: TITLE },
        { name: "description", content: DESCRIPTION },
        { property: "og:title", content: TITLE },
        { property: "og:description", content: DESCRIPTION },
        { property: "og:type", content: "website" },
        { property: "og:url", content: SITE_URL },
        { property: "og:site_name", content: "Prathamesh Patil" },
        { property: "og:locale", content: "en_IN" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: TITLE },
        { name: "twitter:description", content: DESCRIPTION },
        ...(image
          ? [
              { property: "og:image", content: image },
              { property: "og:image:width", content: "1200" },
              { property: "og:image:height", content: "630" },
              {
                property: "og:image:alt",
                content: "Prathamesh, AI / ML Engineer, beside a glowing core in deep space",
              },
              { name: "twitter:image", content: image },
            ]
          : []),
      ],
      links: [{ rel: "canonical", href: SITE_URL }],
      scripts: [{ type: "application/ld+json", children: JSON.stringify(PERSON_SCHEMA) }],
    };
  },
  errorComponent: HomeError,
  notFoundComponent: HomeNotFound,
  component: Index,
});

function HomeError() {
  return (
    <p className="flex min-h-screen items-center justify-center bg-background px-6 text-center text-foreground">
      This page didn't load. Please refresh.
    </p>
  );
}

function HomeNotFound() {
  return (
    <p className="flex min-h-screen items-center justify-center bg-background px-6 text-center text-foreground">
      Page not found.
    </p>
  );
}

function Index() {
  const { profile } = usePortfolio();
  const { progress } = useJourney();
  const { mode, canAnimate, skipped, setSkipped } = useSceneMode();
  const stops = useMemo(() => projectStops(projectGroups.main), []);
  const scene = mode === "full" || mode === "lite";
  const rail = useMemo(
    () =>
      railStops(
        stops.map((stop) => stop.project),
        scene && stops.length > 0,
      ),
    [stops, scene],
  );
  // Skipping or replaying the animation changes the page's length, so the visitor is put back on the screen they were at.
  const keep = useRef<string | null>(null);
  const toggleAnimation = () => {
    const middle = window.innerHeight / 2;
    const current = [...document.querySelectorAll<HTMLElement>("main section[id]")]
      .filter((section) => section.getBoundingClientRect().top <= middle)
      .pop();
    keep.current = current?.id ?? "home";
    setSkipped(!skipped);
  };
  useEffect(() => {
    const id = keep.current;
    if (!id) return;
    keep.current = null;
    const target =
      document.getElementById(id) ??
      document.getElementById(id.startsWith("stop-") ? "projects" : "home");
    scrollToY(target ? target.getBoundingClientRect().top + window.scrollY : 0, true);
  }, [mode]);
  // The cursor and page edges live outside this wrapper, so the night tokens also go on <html> while home is open.
  useEffect(() => {
    document.documentElement.classList.add("night");
    return () => document.documentElement.classList.remove("night");
  }, []);
  return (
    <div className="night relative min-h-screen bg-background text-foreground">
      <SkipLink href="#main">Skip to content</SkipLink>
      <SkipLink href="#company">Skip the intro</SkipLink>
      <ScrollProgress />
      <SpaceBackdrop progress={progress} brand={profile.shortName} spots={stops} mode={mode} />
      {/* The 3D scene carries the skill logos itself; the still picture keeps the flat ones. */}
      {mode === "still" && <FloatingLogos tools={tools} />}
      <Navbar shortName={profile.shortName} resume={profile.resume} />
      {mode && <ProgressRail stops={rail} />}
      {canAnimate && (
        <button
          type="button"
          data-skip-animation
          onClick={toggleAnimation}
          className="fixed bottom-3 left-4 z-40 rounded-full bg-background/70 px-3 py-1 text-xs font-medium text-foreground underline underline-offset-4 backdrop-blur-md transition-colors hover:text-primary focus-visible:text-primary sm:left-6"
        >
          {skipped ? "Play the animation" : "Skip the animation"}
        </button>
      )}
      <div className="relative z-10">
        <main id="main" tabIndex={-1} className="outline-hidden">
          <Journey
            profile={profile}
            projects={projectGroups.main}
            stops={stops}
            skills={toolGroups}
            clusters={logoGroups}
            scene={scene}
            still={mode === "still"}
          />
          <MoreProjects projects={projects} />
          <LatestWriting />
          <ContactSection profile={profile} />
        </main>
        <Footer profile={profile} />
      </div>
    </div>
  );
}
