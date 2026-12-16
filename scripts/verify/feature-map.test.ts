import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const root = process.cwd();
const featuresDir = path.join(root, ".claude", "skills", "verify-grindstone", "features");
const specsDir = path.join(root, "e2e", "features");
const appDir = path.join(root, "src", "app");

const requiredSections = [
  "Sub-features",
  "How to get to it (user POV)",
  "Driving it with Playwright",
  "Gotchas"
];

function featureFiles() {
  return fs.readdirSync(featuresDir).filter((file) => file.endsWith(".md") && file !== "README.md").sort();
}

function sectionBody(markdown: string, heading: string) {
  const start = markdown.indexOf(`## ${heading}\n`);
  if (start === -1) return "";
  const rest = markdown.slice(start + heading.length + 4);
  const end = rest.search(/^## /m);
  return end === -1 ? rest : rest.slice(0, end);
}

function readFeature(file: string) {
  return fs.readFileSync(path.join(featuresDir, file), "utf8").replace(/\r\n/g, "\n");
}

function subFeatureIds(markdown: string) {
  return [...sectionBody(markdown, "Sub-features").matchAll(/^- `([a-z0-9-]+)`:/gm)].map((match) => match[1]);
}

function specTestIds(specFile: string) {
  const source = fs.readFileSync(specFile, "utf8");
  return [...source.matchAll(/\btest\(\s*["'`]([a-z0-9-]+):/g)].map((match) => match[1]);
}

function pageRoutes(dir: string, segments: string[] = []): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      const isRouteGroup = /^\(.*\)$/.test(entry.name);
      const isPrivate = entry.name.startsWith("_");
      if (isPrivate) return [];
      return pageRoutes(path.join(dir, entry.name), isRouteGroup ? segments : [...segments, entry.name]);
    }
    return /^page\.(tsx|ts|jsx|js)$/.test(entry.name) ? [`/${segments.join("/")}`] : [];
  });
}

describe("feature map", () => {
  const files = featureFiles();

  it("has at least one feature", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it("lists every feature file in the README", () => {
    const readme = fs.readFileSync(path.join(featuresDir, "README.md"), "utf8");
    const missing = files.filter((file) => !readme.includes(`(./${file})`));
    expect(missing).toEqual([]);
  });

  it("covers every page route", () => {
    const entryPoints = files.map((file) => sectionBody(readFeature(file), "How to get to it (user POV)")).join("\n");
    const uncovered = pageRoutes(appDir).filter((route) => !entryPoints.includes(`\`${route}\``));
    expect(uncovered).toEqual([]);
  });

  describe.each(files)("%s", (file) => {
    const markdown = readFeature(file);
    const feature = file.replace(/\.md$/, "");
    const specFile = path.join(specsDir, `${feature}.spec.ts`);

    it("starts with an H1 and has the four sections in order", () => {
      expect(markdown.startsWith("# ")).toBe(true);
      const headings = [...markdown.matchAll(/^## (.+)$/gm)].map((match) => match[1]);
      expect(headings).toEqual(requiredSections);
    });

    it("has a Playwright journey whose tests match its sub-features", () => {
      expect(fs.existsSync(specFile), `missing ${path.relative(root, specFile)}`).toBe(true);
      const ids = subFeatureIds(markdown);
      expect(ids.length).toBeGreaterThan(0);
      expect(specTestIds(specFile).sort()).toEqual([...ids].sort());
    });
  });
});
