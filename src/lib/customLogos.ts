import { normalizeTool } from "./toolAliases";

/** Full-colour logos kept as files in public/logos/. Key = normalised tool name. */
const files: Record<string, string> = {
  matplotlib: "/logos/matplotlib.svg",
};

export function customLogoFile(name: string): string | undefined {
  return files[normalizeTool(name)];
}