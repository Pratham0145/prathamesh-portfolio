import skills from "../content/skills.json";
import { hasRealLogo } from "./toolLogo";

export interface SkillGroup {
  group: string;
  items: string[];
}

/** The curated skills, by category: src/content/skills.json is the only source. */
export const SKILL_GROUPS: SkillGroup[] = skills.groups;
export const SKILLS: string[] = SKILL_GROUPS.flatMap((group) => group.items);
/** The same categories with only the skills that have a real logo: what the 3D field draws. */
export const LOGO_GROUPS: SkillGroup[] = SKILL_GROUPS.map((group) => ({
  group: group.group,
  items: group.items.filter(hasRealLogo),
}));
