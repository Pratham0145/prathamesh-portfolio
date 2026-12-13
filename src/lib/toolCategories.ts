import skills from "../content/skills.json";
import { normalizeTool } from "./toolAliases";

/** The skill categories, in the order of src/content/skills.json; each takes one of the skill hues. */
export const CATEGORY_ORDER: readonly string[] = skills.groups.map((group) => group.group);

const byKey = new Map(
  skills.groups.flatMap((group) => group.items.map((name) => [normalizeTool(name), group.group])),
);

/** The category of a curated skill; undefined for anything that is not in the list. */
export function categoryOf(name: string): string | undefined {
  return byKey.get(normalizeTool(name));
}
