import type { Profile, Project } from "@/types/portfolio";
import type { ProjectStop } from "@/lib/projectStops";
import { ProjectStops } from "./ProjectStops";
import { CompanySection } from "./CompanySection";
import { SkillsStop } from "./SkillsStop";
import { HeroSection } from "../HeroSection";

/** The flight's stops, in order: the opening screen, the company nebula, one screen per project, then the skills constellation. */
export function Journey({
  profile,
  projects,
  stops,
  skills,
  clusters,
  scene,
  still,
}: {
  profile: Profile;
  projects: Project[];
  stops: ProjectStop<Project>[];
  /** Every tool by category, and the categories that float as clusters. */
  skills: { group: string; items: string[] }[];
  clusters: { group: string; items: string[] }[];
  /** True when the 3D scene runs (desktop or phone). */
  scene: boolean;
  /** True when the 3D scene is replaced by a still picture: the hero keeps its normal height. */
  still: boolean;
}) {
  return (
    <div id="journey" className="relative">
      <HeroSection profile={profile} tall={!still} fade={scene} />
      <CompanySection profile={profile} tall={scene} />
      <div id="projects">
        <ProjectStops projects={projects} stops={stops} scene={scene} />
      </div>
      <SkillsStop groups={skills} clusters={clusters} scene={scene} />
    </div>
  );
}
