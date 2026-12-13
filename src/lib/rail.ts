/** A marker on the home page's progress rail: the screen it jumps to and its name. */
export interface RailStop {
  id: string;
  label: string;
}

/**
 * The rail's markers in page order: the opening, the company, one per project stop, the skills and the contact screen.
 * Without the 3D scene the projects share one screen, so they share one marker.
 */
export function railStops(projects: { id: string; title: string }[], scene: boolean): RailStop[] {
  return [
    { id: "home", label: "Home" },
    { id: "company", label: "Company" },
    ...(scene
      ? projects.map((project) => ({ id: `stop-${project.id}`, label: project.title }))
      : [{ id: "projects", label: "Projects" }]),
    { id: "skills", label: "Skills" },
    { id: "contact", label: "Contact" },
  ];
}

/** How far along the rail the page is, 0 to 1, with the markers evenly spaced. `tops` are the markers' page offsets, in order. */
export function railProgress(scrolled: number, tops: number[]): number {
  const last = tops.length - 1;
  if (last < 1) return 0;
  for (let i = last; i >= 0; i -= 1) {
    const top = tops[i] ?? 0;
    if (scrolled < top) continue;
    const next = tops[i + 1];
    if (next === undefined || next <= top) return i / last;
    return (i + Math.min(1, (scrolled - top) / (next - top))) / last;
  }
  return 0;
}

/** Index of the marker the visitor is at: the last one whose screen has reached the middle of the window. */
export function railActive(scrolled: number, tops: number[], viewport: number): number {
  let active = 0;
  tops.forEach((top, i) => {
    if (scrolled + viewport * 0.5 >= top) active = i;
  });
  return active;
}
