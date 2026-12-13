import type { ReactNode } from "react";
import { usePortfolio } from "@/hooks/usePortfolio";
import { tools } from "@/lib/content";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { FloatingLogos } from "./FloatingLogos";
import { SkipLink } from "./SkipLink";

/** Shared chrome for secondary pages (blog). */
export function SiteShell({ children }: { children: ReactNode }) {
  const { profile } = usePortfolio();
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <SkipLink href="#main">Skip to content</SkipLink>
      <FloatingLogos tools={tools} />
      <div className="paper-overlay" aria-hidden />
      <Navbar shortName={profile.shortName} resume={profile.resume} />
      <div className="relative z-10">
        <main id="main" tabIndex={-1} className="min-h-[80vh] pt-28 outline-hidden">
          {children}
        </main>
        <Footer profile={profile} />
      </div>
    </div>
  );
}
