/**
 * Live values the home page's DOM shares with the 3D scene without re-rendering it.
 * Written only in the browser (effects and event handlers), read inside the scene's frame loop.
 */
export const sceneBridge: {
  /** How far the opening screen has been scrolled, 0 to 1; the particles condense with it. */
  heroScroll: number;
  /** Small label the scene moves onto the skill logo under the pointer (desktop only). */
  skillTip: HTMLElement | null;
  /** Category names of the skills constellation; the scene moves each under its cluster of logos. */
  skillLabels: (HTMLElement | null)[];
  /** Name labels of the constellation's logos, by tool name; the scene moves each under its logo (desktop only). */
  skillNames: Map<string, HTMLElement>;
} = {
  heroScroll: 0,
  skillTip: null,
  skillLabels: [],
  skillNames: new Map(),
};
