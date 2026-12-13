import { toolSlug } from "./toolAliases";
import { bundledToolIcon } from "./toolIcons";
import { customToolIcon } from "./customIcons";
import { customLogoFile, logoHasWhiteBase } from "./customLogos";

export type ToolLogo =
  | { kind: "path"; path: string; color: string; evenodd: boolean }
  | { kind: "file"; src: string; whiteBase: boolean }
  | { kind: "cdn"; slug: string }
  | { kind: "badge" };

/** A tool's logo, in the one order used everywhere: bundled Simple Icon, custom icon or file, Simple Icons CDN, text badge. */
export function toolLogo(name: string): ToolLogo {
  const bundled = bundledToolIcon(name);
  if (bundled) return { kind: "path", ...bundled, evenodd: false };
  const custom = customToolIcon(name);
  if (custom) {
    return {
      kind: "path",
      path: custom.path,
      color: custom.color,
      evenodd: custom.evenodd === true,
    };
  }
  const src = customLogoFile(name);
  if (src) return { kind: "file", src, whiteBase: logoHasWhiteBase(name) };
  const slug = toolSlug(name);
  return slug ? { kind: "cdn", slug } : { kind: "badge" };
}

/** True when the logo ships with the site (a path or a file), so the 3D field can draw it. */
export function hasRealLogo(name: string): boolean {
  const { kind } = toolLogo(name);
  return kind === "path" || kind === "file";
}
