import type { ProjectGroup } from "./projectGroups";

export type MoreProjectsFilter = "all" | "work" | "personal";

/** Only explicitly archived work and personal projects belong to the flat section. */
export function moreProjects<T extends { group: ProjectGroup }>(projects: readonly T[]): T[] {
  return projects.filter((project) => project.group === "earlier" || project.group === "personal");
}

export function moreProjectsFilters(
  projects: readonly { group: ProjectGroup }[],
): MoreProjectsFilter[] {
  return moreProjects(projects).some((project) => project.group === "personal")
    ? ["all", "work", "personal"]
    : ["all", "work"];
}

export function moreProjectsFilter(
  value: unknown,
  projects: readonly { group: ProjectGroup }[],
): MoreProjectsFilter {
  return moreProjectsFilters(projects).find((filter) => filter === value) ?? "all";
}

export function filterMoreProjects<T extends { group: ProjectGroup }>(
  projects: readonly T[],
  filter: MoreProjectsFilter,
): T[] {
  return moreProjects(projects).filter(
    (project) => filter === "all" || project.group === (filter === "work" ? "earlier" : "personal"),
  );
}
