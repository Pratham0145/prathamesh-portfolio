import { createFileRoute } from "@tanstack/react-router";
import { usePortfolio } from "@/hooks/usePortfolio";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { AboutSection } from "@/components/AboutSection";
import { ExperienceSection } from "@/components/ExperienceSection";
import { ServicesSection } from "@/components/ServicesSection";
import { ProjectsSection } from "@/components/ProjectsSection";
import { SkillsSection } from "@/components/SkillsSection";
import { PullQuote } from "@/components/PullQuote";
import { ScrollProgress } from "@/components/ScrollProgress";
import { BackgroundModel } from "@/components/BackgroundModel";
import { FloatingLogos } from "@/components/FloatingLogos";
import { ImpactStats } from "@/components/ImpactStats";
import { ContactSection } from "@/components/ContactSection";
import { Footer } from "@/components/Footer";
import { LatestWriting } from "@/components/LatestWriting";
import { projects, tools, toolGroups } from "@/lib/content";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Prathamesh Patil — AI / ML Engineer" },
      {
        name: "description",
        content:
          "Prathamesh Patil is an AI / ML engineer building LangGraph agents, RAG pipelines and production ML systems.",
      },
      { property: "og:title", content: "Prathamesh Patil — AI / ML Engineer" },
      {
        property: "og:description",
        content: "Agents · RAG · Recommendation systems · Forecasting. Selected work.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { profile, experience, services, thoughts, impactStats } = usePortfolio();
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <ScrollProgress />
      <BackgroundModel />
      <FloatingLogos tools={tools} />
      <div className="paper-overlay" aria-hidden />
      <Navbar shortName={profile.shortName} resume={profile.resume} />
      <div className="relative z-10">
        <main>
          <HeroSection profile={profile} />
          <AboutSection profile={profile} />
          <ImpactStats stats={impactStats} />
          <PullQuote text={thoughts[0]} />
          <ExperienceSection experience={experience} />
          <ServicesSection services={services} />
          <PullQuote text={thoughts[1]} />
          <ProjectsSection projects={projects} />
          <SkillsSection groups={toolGroups} tools={tools} />
          <LatestWriting />
          <PullQuote text={thoughts[2]} />
          <ContactSection profile={profile} />
        </main>
        <Footer profile={profile} />
      </div>
    </div>
  );
}
