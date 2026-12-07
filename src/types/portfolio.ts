export interface Social {
  github?: string;
  instagram?: string;
  linkedin?: string;
  email?: string;
  phone?: string;
  website?: string;
}

export interface Profile {
  name: string;
  shortName: string;
  tagline: string;
  thought: string[];
  role: string;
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
