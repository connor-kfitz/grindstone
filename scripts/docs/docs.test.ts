import fs from "node:fs";
import path from "node:path";

import { ESLint } from "eslint";
import { beforeAll, describe, expect, it } from "vitest";

const root = process.cwd();
const maxClaudeMdLines = 50;
const sampleSourceFiles = ["src/app/page.tsx", "src/lib/helpers.ts", "src/lib/drills.ts", "src/hooks/use-sample.ts", "scripts/sample.ts"];

function readDoc(file: string) {
  return fs.readFileSync(path.join(root, file), "utf8").replace(/\r\n/g, "\n");
}

function withoutCodeBlocks(markdown: string) {
  return markdown.replace(/^```[\s\S]*?^```$/gm, "");
}

function lintTableRows(markdown: string) {
  const start = markdown.indexOf("## Enforced by lint\n");
  if (start === -1) return [];
  const section = markdown.slice(start).split(/^## (?!Enforced by lint)/m)[0] ?? "";
  return section
    .split("\n")
    .filter((line) => line.startsWith("|") && !/^\|[\s|:-]+\|$/.test(line))
    .slice(1)
    .map((line) => {
      const cells = line.split("|").map((cell) => cell.trim()).filter(Boolean);
      return { convention: cells[0] ?? "", rules: backticked(cells[cells.length - 1] ?? "") }
    });
}

function backticked(text: string) {
  return [...text.matchAll(/`([^`]+)`/g)].flatMap((match) => (match[1] ? [match[1]] : []));
}

function isFilePath(reference: string) {
  if (/[\s*]/.test(reference) || reference.startsWith("@/") || reference.includes(":")) return false;
  return reference.endsWith("/") || /\.(md|json|js|mjs|ts|tsx|mts|yml|yaml)$/.test(reference);
}

function isError(setting: unknown) {
  const severity = Array.isArray(setting) ? setting[0] : setting;
  return severity === 2 || severity === "error";
}

function gitignoredRoots() {
  return readDoc(".gitignore").split("\n").filter((line) => line.startsWith("/")).map((line) => line.slice(1).replace(/\/$/, ""));
}

describe("code-conventions.md", () => {
  const rows = lintTableRows(readDoc("code-conventions.md"));
  let activeRules = new Set<string>();

  beforeAll(async () => {
    const eslint = new ESLint({ cwd: root });
    const configs = await Promise.all(sampleSourceFiles.map((file) => eslint.calculateConfigForFile(path.join(root, file))));
    activeRules = new Set(configs.flatMap((config) =>
      Object.entries(config?.rules ?? {}).filter(([, setting]) => isError(setting)).map(([name]) => name)
    ));
  });

  it("has a lint table", () => {
    expect(rows.length).toBeGreaterThan(0);
  });

  it("names a rule for every convention", () => {
    const unenforced = rows.filter((row) => row.rules.length === 0).map((row) => row.convention);
    expect(unenforced).toEqual([]);
  });

  it("only names rules that are switched on", () => {
    const broken = rows.flatMap((row) => row.rules.filter((rule) => !activeRules.has(rule)).map((rule) => `${row.convention}: ${rule}`));
    expect(broken).toEqual([]);
  });
});

describe("CLAUDE.md", () => {
  const claudeMd = readDoc("CLAUDE.md");

  it(`stays under ${maxClaudeMdLines} lines`, () => {
    expect(claudeMd.trimEnd().split("\n").length).toBeLessThanOrEqual(maxClaudeMdLines);
  });

  it("points to code-conventions.md and PLAN.md", () => {
    expect(claudeMd).toContain("`code-conventions.md`");
    expect(claudeMd).toContain("`PLAN.md`");
  });
});

describe("agent-facing docs", () => {
  it.each(["CLAUDE.md", "AGENTS.md", "README.md"])("%s only references files that exist", (doc) => {
    const ignored = gitignoredRoots();
    const missing = backticked(withoutCodeBlocks(readDoc(doc)))
      .filter(isFilePath)
      .filter((reference) => !ignored.some((ignoredRoot) => reference === ignoredRoot || reference.startsWith(`${ignoredRoot}/`)))
      .filter((reference) => !fs.existsSync(path.join(root, reference)));
    expect(missing).toEqual([]);
  });
});
