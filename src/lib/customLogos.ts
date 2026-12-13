import { normalizeTool } from "./toolAliases";

/** Full-colour logos kept as files in public/logos/. Key = normalised tool name. */
const files: Record<string, string> = {
  matplotlib: "/logos/matplotlib.svg",
  langfuse: "/logos/langfuse.svg",
};

/** Files drawn on a white base: their one-colour version drops the white instead of filling the whole shape. */
const whiteBased = new Set(["matplotlib"]);

export function customLogoFile(name: string): string | undefined {
  return files[normalizeTool(name)];
}

export function logoHasWhiteBase(name: string): boolean {
  return whiteBased.has(normalizeTool(name));
}
