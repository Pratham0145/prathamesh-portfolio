import { LAYER_TOKENS, SKILL_TOKENS } from "./layers";

/** Element whose CSS tokens the 3D scenes read: the night-themed home wrapper when present. */
export function themeRoot(): HTMLElement {
  return document.querySelector<HTMLElement>(".night") ?? document.documentElement;
}

export function themeToken(name: string): string {
  return getComputedStyle(themeRoot()).getPropertyValue(name).trim();
}

/** The per-layer hues (--layer-1 to --layer-4), in order. */
export function layerColors(): string[] {
  return LAYER_TOKENS.map((token) => themeToken(token));
}

/** The skill categories' hues, in order. */
export function skillColors(): string[] {
  return SKILL_TOKENS.map((token) => themeToken(token));
}
