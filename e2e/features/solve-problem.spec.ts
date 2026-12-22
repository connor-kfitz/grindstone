import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { emptyProgress, entrySource, problemFiles, sourceFiles, testsUpTo, withProblemRun } from "../../src/lib/helpers";
import { loadProblems } from "../../src/lib/problems";
import { progressStorageKey } from "../../src/lib/progress";
import { editorText, pasteCode } from "../editor";
import { captureEvidence } from "../evidence";
import { languageSelect, pickLanguage } from "../language";

const problem = loadProblems().find((candidate) => candidate.id === "bank-system");
if (!problem) throw new Error("Problem bank-system not found");
const bank = problem;
const scheduler = loadProblems().find((candidate) => candidate.id === "task-scheduler");
if (!scheduler) throw new Error("Problem task-scheduler not found");
const schedulerProblem = scheduler;
const schedulerTests = testsUpTo(schedulerProblem, 1).length;
const levelTitle = (level: number) => `Level ${level}: ${bank.levels[level - 1]?.title ?? ""}`;
const testCount = (level: number) => testsUpTo(bank, level).length;

function seedPassedLevel(page: Page, level: number) {
  const progress = withProblemRun(emptyProgress(), { problemId: bank.id, language: "typescript", level, passed: true, counted: true, at: new Date() });
  return page.addInitScript(([key, value]) => {
    if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, value);
  }, [progressStorageKey, JSON.stringify(progress)] as const);
}

function levelsList(page: Page) {
  return page.getByRole("list", { name: "Levels" });
}

function levelTests(page: Page, level: number) {
  return page.getByRole("region", { name: `Level ${level} tests` });
}

async function openProblem(page: Page, query = "") {
  await page.goto(`/problems/bank-system${query}`);
  await expect(page.getByRole("heading", { level: 1, name: bank.title })).toBeVisible();
}

function fileTab(page: Page, name: string) {
  return page.getByRole("tablist", { name: "Files" }).getByRole("tab", { name });
}

async function pasteFiles(page: Page, files: Record<string, string>) {
  for (const [name, code] of Object.entries(files)) {
    await fileTab(page, name).click();
    await expect(fileTab(page, name)).toHaveAttribute("aria-selected", "true");
    await pasteCode(page, code);
  }
}

async function runTests(page: Page, code?: string) {
  if (code !== undefined) await pasteCode(page, code);
  await page.getByRole("button", { name: "Run tests" }).click();
}

test.describe("solve-problem", () => {
  test("problem-open: the problem page shows level 1 in Python and locks the rest", async ({ page }) => {
    await openProblem(page);
    await expect(levelsList(page).getByRole("heading", { name: levelTitle(1) })).toBeVisible();
    await expect(levelsList(page).getByText("create_account(timestamp, account_id)")).toBeVisible();
    await expect.poll(() => editorText(page)).toContain("class Bank:");
    await expect(levelsList(page).getByRole("listitem").filter({ hasText: "Locked" })).toHaveCount(bank.levels.length - 1);
    await captureEvidence(page, "solve-problem", "problem-open");
  });

  test("problem-open-language: ?lang=typescript shows TypeScript names and starter", async ({ page }) => {
    await openProblem(page, "?lang=typescript");
    await expect(languageSelect(page)).toHaveText("TypeScript");
    await expect(levelsList(page).getByText("createAccount(timestamp, accountId)")).toBeVisible();
    await expect.poll(() => editorText(page)).toContain("class Bank {");
    await captureEvidence(page, "solve-problem", "problem-open-language");
  });

  test("problem-run-fail: the starter fails level 1 with step-by-step rows", async ({ page }) => {
    await openProblem(page, "?lang=typescript");
    await runTests(page);
    await expect(page.getByRole("status")).toHaveText(`0 of ${testCount(1)} tests passed`);
    await expect(page.getByRole("heading", { name: `Level 1 · 0 of ${testCount(1)} passed` })).toBeVisible();
    const row = levelTests(page, 1).getByRole("listitem").filter({ hasText: "Fail: An account can only be opened once" });
    const firstStep = row.getByRole("list", { name: "Steps" }).getByRole("listitem").first();
    await expect(firstStep).toContainText("createAccount(1, \"alice\")");
    await expect(firstStep).toContainText("expected true, got false");
    await captureEvidence(page, "solve-problem", "problem-run-fail");
  });

  test("problem-level-unlock: passing level 1 unlocks level 2 and keeps level 1's tests", async ({ page }) => {
    await openProblem(page, "?lang=typescript");
    await runTests(page, entrySource(bank, "typescript", "solution"));
    await expect(page.getByRole("status")).toHaveText(`All ${testCount(1)} tests passed`);
    await expect(page.getByText("Level 1 passed in TypeScript")).toBeVisible();
    await page.getByRole("button", { name: "Go to level 2" }).click();
    await expect(levelsList(page).getByRole("heading", { name: levelTitle(2) })).toBeVisible();
    await expect(levelsList(page).getByText(levelTitle(1))).toBeVisible();
    await runTests(page);
    await expect(page.getByRole("status")).toHaveText(`All ${testCount(2)} tests passed`);
    await expect(levelTests(page, 1)).toBeVisible();
    await expect(levelTests(page, 2)).toBeVisible();
    await captureEvidence(page, "solve-problem", "problem-level-unlock");
  });

  test("problem-regression: breaking an earlier level is flagged", async ({ page }) => {
    await seedPassedLevel(page, 1);
    await openProblem(page, "?lang=typescript");
    await expect(levelsList(page).getByRole("heading", { name: levelTitle(2) })).toBeVisible();
    await runTests(page);
    await expect(page.getByText("A test from an earlier level fails: something you changed broke it.")).toBeVisible();
    await expect(page.getByRole("heading", { name: `Level 1 · 0 of ${testCount(1)} passed` })).toBeVisible();
    await captureEvidence(page, "solve-problem", "problem-regression");
  });

  test("problem-solved: passing the last level solves the problem in that language", async ({ page }) => {
    const last = bank.levels.length;
    await seedPassedLevel(page, last - 1);
    await openProblem(page, "?lang=typescript");
    await runTests(page, entrySource(bank, "typescript", "solution"));
    await expect(page.getByRole("status")).toHaveText(`All ${testCount(last)} tests passed`);
    await expect(page.getByText(`Solved in TypeScript: all ${last} levels`)).toBeVisible();
    await captureEvidence(page, "solve-problem", "problem-solved");
    await page.getByRole("button", { name: "Now solve it in Python" }).click();
    await expect(languageSelect(page)).toHaveText("Python");
    await expect(levelsList(page).getByRole("heading", { name: levelTitle(1) })).toBeVisible();
  });

  test("problem-run-pass-python: the Python solution passes level 1", async ({ page }) => {
    test.setTimeout(90_000);
    await openProblem(page);
    await pickLanguage(page, "Python");
    await runTests(page, entrySource(bank, "python", "solution"));
    await expect(page.getByRole("status")).toHaveText(`All ${testCount(1)} tests passed`, { timeout: 60_000 });
    await captureEvidence(page, "solve-problem", "problem-run-pass-python");
  });

  test("problem-draft-restored: code survives a reload", async ({ page }) => {
    await openProblem(page, "?lang=typescript");
    await pasteCode(page, "class Bank { createAccount() { return 42; } }\n");
    await expect(page.getByText("Draft saved in this browser.")).toBeVisible();
    await page.reload();
    await expect.poll(() => editorText(page)).toContain("return 42;");
    await page.getByRole("button", { name: "Reset code" }).click();
    await expect.poll(() => editorText(page)).toContain("createAccount(timestamp: number, accountId: string): boolean {");
    await expect(page.getByRole("button", { name: "Undo reset" })).toBeVisible();
    await captureEvidence(page, "solve-problem", "problem-draft-restored");
  });

  test("problem-not-found: an unknown problem shows the not-found page", async ({ page }) => {
    await page.goto("/problems/no-such-problem");
    await expect(page.getByText("This page could not be found")).toBeVisible();
    await expect(page.locator("meta[name=\"robots\"][content=\"noindex\"]").first()).toBeAttached();
    await captureEvidence(page, "solve-problem", "problem-not-found");
  });

  test("problem-files-tabs: a multi-file problem shows a tab per file, opening on the entry", async ({ page }) => {
    await page.goto("/problems/task-scheduler?lang=typescript");
    await expect(page.getByRole("heading", { level: 1, name: schedulerProblem.title })).toBeVisible();
    await expect(page.getByRole("tablist", { name: "Files" }).getByRole("tab")).toHaveText(["models.ts", "scheduler.ts"]);
    await expect(fileTab(page, "scheduler.ts")).toHaveAttribute("aria-selected", "true");
    await expect.poll(() => editorText(page)).toContain("import { Task } from \"./models\";");
    await fileTab(page, "models.ts").click();
    await expect.poll(() => editorText(page)).toContain("export class Task {");
    await captureEvidence(page, "solve-problem", "problem-files-tabs");
  });

  test("problem-files-run: files that import each other pass in TypeScript and Python", async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/problems/task-scheduler?lang=typescript");
    await pasteFiles(page, sourceFiles(problemFiles(schedulerProblem, "typescript"), "solution"));
    await runTests(page);
    await expect(page.getByRole("status")).toHaveText(`All ${schedulerTests} tests passed`);
    await pickLanguage(page, "Python");
    await expect(page.getByRole("tablist", { name: "Files" }).getByRole("tab")).toHaveText(["models.py", "scheduler.py"]);
    await pasteFiles(page, sourceFiles(problemFiles(schedulerProblem, "python"), "solution"));
    await runTests(page);
    await expect(page.getByRole("status")).toHaveText(`All ${schedulerTests} tests passed`, { timeout: 60_000 });
    await captureEvidence(page, "solve-problem", "problem-files-run");
  });

  test("problem-files-error: an error names its file, and Go to opens that tab", async ({ page }) => {
    await page.goto("/problems/task-scheduler?lang=typescript");
    await pasteFiles(page, { "models.ts": "export class Task {\n  constructor(\n}\n", "scheduler.ts": entrySource(schedulerProblem, "typescript", "solution") });
    await runTests(page);
    await expect(page.getByText("Your code stopped on line 3 of models.ts")).toBeVisible();
    await page.getByRole("button", { name: "Go to models.ts, line 3" }).click();
    await expect(fileTab(page, "models.ts")).toHaveAttribute("aria-selected", "true");
    await expect.poll(() => editorText(page)).toContain("constructor(");
    await captureEvidence(page, "solve-problem", "problem-files-error");
  });

  test("problem-files-drafts: each file's draft survives a reload, and Reset restores them all", async ({ page }) => {
    await page.goto("/problems/task-scheduler?lang=typescript");
    await pasteFiles(page, { "models.ts": "export class Task {}\n// edited models\n", "scheduler.ts": "export class TaskScheduler {}\n// edited scheduler\n" });
    await expect(page.getByText("Draft saved in this browser.")).toBeVisible();
    await page.reload();
    await expect.poll(() => editorText(page)).toContain("// edited scheduler");
    await fileTab(page, "models.ts").click();
    await expect.poll(() => editorText(page)).toContain("// edited models");
    await page.getByRole("button", { name: "Reset code" }).click();
    await expect.poll(() => editorText(page)).toContain("constructor(public name: string, public priority: number) {}");
    await fileTab(page, "scheduler.ts").click();
    await expect.poll(() => editorText(page)).toContain("import { Task } from \"./models\";");
    await expect(page.getByRole("button", { name: "Undo reset" })).toBeVisible();
    await captureEvidence(page, "solve-problem", "problem-files-drafts");
  });
});
