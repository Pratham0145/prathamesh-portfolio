/** Where a project shows (frontmatter key: group). No key means the main stack and the case-study circle. */
export const PROJECT_GROUPS = ["main", "earlier", "labs", "personal"] as const;
export type ProjectGroup = (typeof PROJECT_GROUPS)[number];

/** Unknown or missing values land in the main stack. */
export function toGroup(value: unknown): ProjectGroup {
  const key = typeof value === "string" ? value.trim().toLowerCase() : "";
  return (PROJECT_GROUPS as readonly string[]).includes(key) ? (key as ProjectGroup) : "main";
}

/** Splits projects by group, keeping their order. */
export function groupProjects<T extends { group: ProjectGroup }>(
  projects: T[],
): Record<ProjectGroup, T[]> {
  return {
    main: projects.filter((project) => project.group === "main"),
    earlier: projects.filter((project) => project.group === "earlier"),
    labs: projects.filter((project) => project.group === "labs"),
    personal: projects.filter((project) => project.group === "personal"),
  };
}
