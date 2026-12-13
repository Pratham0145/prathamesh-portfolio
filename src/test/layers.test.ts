/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  LAYER_TOKENS,
  SKILL_TOKENS,
  layerColorCss,
  layerMix,
  layerToken,
  skillToken,
} from "../lib/layers";
import { SCENES } from "../lib/scenes";
import { parseFrontmatter } from "../lib/frontmatter";

const css = readFileSync(join(import.meta.dir, "../styles.css"), "utf8");
const night = css.slice(css.indexOf("\n.night {"));
const token = (name: string) =>
  night.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, "i"))?.[1] ?? "";

const luminance = (hex: string) => {
  const channel = (i: number) => {
    const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

describe("layer colors", () => {
  test("the flight starts in the first hue and ends in the last: teal to green", () => {
    expect(layerColorCss(0, 4)).toBe("var(--layer-1)");
    expect(layerColorCss(1, 4)).toBe("var(--layer-4)");
  });
  test("each hue shows on its own at its fifth of the flight, and two blend equally halfway between", () => {
    for (let i = 0; i < 4; i += 1) {
      expect(layerMix((i + 1) / 5, 4)).toMatchObject({ from: i, amount: 0 });
    }
    expect(layerMix(0.5, 4)).toEqual({ from: 1, to: 2, amount: 0.5 });
    expect(layerColorCss(0.5, 4)).toBe("color-mix(in oklab, var(--layer-3) 50%, var(--layer-2))");
  });
  test("there are four layer tokens, reused in order past the fourth", () => {
    expect(LAYER_TOKENS).toHaveLength(4);
    expect(layerToken(4)).toBe("--layer-1");
  });
  test("the skills get six hues: the four home hues plus two of their own", () => {
    expect(SKILL_TOKENS).toHaveLength(6);
    expect(SKILL_TOKENS.slice(0, 4)).toEqual([...LAYER_TOKENS]);
    expect(new Set(SKILL_TOKENS.map((name) => token(name))).size).toBe(6);
    expect(skillToken(5)).toBe("--skill-6");
    expect(skillToken(6)).toBe("--layer-1");
  });
  test("every layer hue and the alert red meet WCAG AA on the night background", () => {
    const background = token("--background");
    expect(background).not.toBe("");
    for (const name of [...SKILL_TOKENS, "--destructive", "--foreground", "--muted-foreground"]) {
      expect(token(name)).not.toBe("");
      expect(contrast(token(name), background)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("project files", () => {
  const dir = join(import.meta.dir, "../content/projects");
  const files = readdirSync(dir).filter((name) => name.endsWith(".md"));
  test("the RAG assistant is no longer a project", () => {
    expect(files).not.toContain("rag-chatbot.md");
    const titles = files.map(
      (name) => parseFrontmatter(readFileSync(join(dir, name), "utf8")).data["title"],
    );
    expect(titles.filter((title) => /\brag\b/i.test(String(title)))).toEqual([]);
  });
  test("every project names a registered scene", () => {
    for (const name of files) {
      const { data } = parseFrontmatter(readFileSync(join(dir, name), "utf8"));
      expect(SCENES as readonly string[]).toContain(String(data["scene"]));
    }
  });
});
