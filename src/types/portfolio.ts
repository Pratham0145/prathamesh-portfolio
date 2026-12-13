import type { SceneType } from "@/lib/scenes";
import type { ProjectGroup } from "@/lib/projectGroups";

export interface Social {
  github?: string;
  instagram?: string;
  linkedin?: string;
  email?: string;
  website?: string;
}

export interface Profile {
  /** Full name: never shown to visitors, kept for the resume and structured data. */
  name: string;
  /** The name visitors see everywhere. */
  shortName: string;
  tagline: string;
  /** Short lines shown in the hero as large quotes, revealed one after another. */
  thought: string[];
  role: string;
  /** Current company, as shown on the company nebula screen. */
  company: string;
  specialization: string;
  location: string;
  careerStart: string;
  resume: string;
  bio: string;
  social: Social;
}

export interface Experience {
  company: string;
  role: string;
  start: string;
  end?: string;
  location: string;
  summary: string;
  highlights: string[];
}

export interface Project {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  role: string;
  featured: boolean;
  order: number;
  stack: string[];
  impact: string[];
  link: string;
  github: string;
  image: string;
  cover: string;
  /** Optional frontmatter key; falls back to "orb". */
  scene: SceneType;
  /** Optional frontmatter key: "earlier", "personal" or "labs"; anything else is the main stack. */
  group: ProjectGroup;
  description: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  summary: string;
  tags: string[];
  cover: string;
  body: string;
}

export interface Testimonial {
  id: string;
  quote: string;
  name: string;
  role: string;
  avatarColor: string;
}

export interface SkillGroup {
  group: string;
  items: string[];
}

export interface Service {
  name: string;
  desc: string;
}

/** Kept as data (the only numbers allowed on the home page); not shown at the moment. */
export interface ImpactStat {
  value: number;
  prefix: string;
  suffix: string;
  label: string;
}

export interface Portfolio {
  profile: Profile;
  thoughts: string[];
  services: Service[];
  impactStats: ImpactStat[];
  experience: Experience[];
  testimonials: Testimonial[];
}
