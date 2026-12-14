/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseFrontmatter } from "../lib/frontmatter";
import { sortProjects } from "../lib/contentUtils";
import { groupProjects, toGroup } from "../lib/projectGroups";
import { SCENES, toScene } from "../lib/scenes";
import { projectStops, stopShown } from "../lib/projectStops";
import { PROJECT_STOPS } from "../lib/journey";
import {
  filterMoreProjects,
  moreProjects,
  moreProjectsFilter,
  moreProjectsFilters,
} from "../lib/moreProjects";

const dir = join(import.meta.dir, "../content/projects");
const all = sortProjects(
  readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .map((name) => {
      const { data, body } = parseFrontmatter(readFileSync(join(dir, name), "utf8"));
      return {
        id: name.replace(/\.md$/, ""),
        title: String(data["title"] ?? ""),
        date: String(data["date"] ?? ""),
        featured: data["featured"] === true,
        order: typeof data["order"] === "number" ? data["order"] : 999,
        scene: toScene(data["scene"]),
        group: toGroup(data["group"]),
        stack: Array.isArray(data["stack"]) ? data["stack"] : [],
        body,
      };
    }),
);
const groups = groupProjects(all);

describe("projects", () => {
  test("group falls back to the main stack when missing or unknown", () => {
    expect(toGroup("Earlier")).toBe("earlier");
    expect(toGroup("labs")).toBe("labs");
    expect(toGroup(undefined)).toBe("main");
    expect(toGroup("archive")).toBe("main");
  });
  test("the five featured projects come in the user's order, each with its scene", () => {
    expect(groups.main.map((p) => [p.id, p.scene])).toEqual([
      ["ai-crm", "hub"],
      ["market-pulse", "radar"],
      ["upc", "graph"],
      ["billing-reconciliation", "ledger"],
      ["llm-platform", "platform"],
    ]);
    expect(groups.main.every((p) => p.featured)).toBe(true);
  });
  test("the AI-enabled CRM lists the stack the user gave", () => {
    expect(groups.main[0]?.stack).toEqual(["LangGraph", "FastAPI", "Redis", "Groq"]);
  });
  test("projects marked earlier stay out of the featured list", () => {
    expect(groups.earlier.map((p) => p.id)).toEqual([
      "reco-engine",
      "revenue-lstm",
      "rag-chatbot",
      "text-to-rule",
    ]);
    expect(groups.main.some((p) => p.group !== "main")).toBe(false);
  });
  test("More projects cards come only from earlier/personal projects, including actual Markdown work", () => {
    const personal = { id: "personal-demo", group: toGroup("personal") };
    const labs = { id: "lab-demo", group: toGroup("labs") };
    const candidates = [...all, personal, labs];
    expect(moreProjects(candidates).map((project) => project.id)).toEqual([
      "reco-engine",
      "revenue-lstm",
      "rag-chatbot",
      "text-to-rule",
      "personal-demo",
    ]);
    expect(groupProjects(candidates).main.map((project) => project.id)).toEqual(
      groups.main.map((project) => project.id),
    );
  });
  test("Work and Personal filters select only their own group; All includes both", () => {
    const candidates = [
      { id: "work", group: toGroup("earlier") },
      { id: "personal", group: toGroup("personal") },
      { id: "main", group: toGroup("main") },
      { id: "labs", group: toGroup("labs") },
    ];
    expect(filterMoreProjects(candidates, "all").map((p) => p.id)).toEqual(["work", "personal"]);
    expect(filterMoreProjects(candidates, "work").map((p) => p.id)).toEqual(["work"]);
    expect(filterMoreProjects(candidates, "personal").map((p) => p.id)).toEqual(["personal"]);
  });
  test("Personal is offered only with personal projects and unavailable URL filters fall back to All", () => {
    expect(moreProjectsFilters(all)).toEqual(["all", "work"]);
    expect(moreProjectsFilter("personal", all)).toBe("all");
    expect(moreProjectsFilter("unknown", all)).toBe("all");
    expect(moreProjectsFilters([{ group: toGroup("personal") }])).toEqual([
      "all",
      "work",
      "personal",
    ]);
  });
  test("no project carries TODO or placeholder text, and the new ones show no numbers", () => {
    for (const project of all) expect(project.body).not.toMatch(/todo|placeholder/i);
    for (const id of ["ai-crm", "billing-reconciliation", "llm-platform"]) {
      const project = all.find((p) => p.id === id);
      expect(project?.body.replace(/n8n/gi, "")).not.toMatch(/\d/);
    }
  });
  test("hub, ledger and platform are registered scenes", () => {
    for (const scene of ["hub", "ledger", "platform"]) {
      expect(SCENES as readonly string[]).toContain(scene);
      expect(String(toScene(scene))).toBe(scene);
    }
  });
  test("all five projects each get a stop, in order, with their own model and hue", () => {
    const stops = projectStops(groups.main);
    expect(stops.map((s) => [s.project.id, s.scene, s.stop, s.hue])).toEqual([
      ["ai-crm", "hub", PROJECT_STOPS[0], 0],
      ["market-pulse", "radar", PROJECT_STOPS[1], 1],
      ["upc", "graph", PROJECT_STOPS[2], 2],
      ["billing-reconciliation", "ledger", PROJECT_STOPS[3], 3],
      ["llm-platform", "platform", PROJECT_STOPS[4], 4],
    ]);
  });
  test("no two project models are ever in sight at once, and each is full size at its stop", () => {
    const stops = projectStops(groups.main);
    for (const stop of stops) expect(stopShown(stop.at, stop.at)).toBe(1);
    for (let i = 0; i <= 4000; i += 1) {
      const progress = i / 4000;
      expect(stops.filter((stop) => stopShown(progress, stop.at) > 0).length).toBeLessThanOrEqual(
        1,
      );
    }
  });
  test("the billing project names no client", () => {
    const billing = all.find((p) => p.id === "billing-reconciliation");
    expect(`${billing?.title} ${billing?.body}`).not.toMatch(
      /airtel|jio|vodafone|bsnl|ooredoo|mtn|client:/i,
    );
  });
  test("a stop shows only what the project file gives: title, subtitle and stack", () => {
    for (const { project } of projectStops(groups.main)) {
      expect(project.title).toBeTruthy();
    }
    const billing = all.find((p) => p.id === "billing-reconciliation");
    expect(billing?.stack).toEqual([]);
    const screen = readFileSync(
      join(import.meta.dir, "../components/space/ProjectStops.tsx"),
      "utf8",
    );
    expect(screen).not.toMatch(/project\.(role|impact|description)|todo/i);
  });
});
