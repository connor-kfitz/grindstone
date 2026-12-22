import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { emptyProgress, testsUpTo, withProblemRun } from "../../src/lib/helpers";
import { loadProblems } from "../../src/lib/problems";
import { progressStorageKey } from "../../src/lib/progress";
import { editorText, pasteCode } from "../editor";
import { captureEvidence } from "../evidence";
import { languageSelect, pickLanguage } from "../language";

const problem = loadProblems().find((candidate) => candidate.id === "bank-system");
if (!problem) throw new Error("Problem bank-system not found");
const bank = problem;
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
    await runTests(page, bank.languages.typescript.solution);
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
    await runTests(page, bank.languages.typescript.solution);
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
    await runTests(page, bank.languages.python.solution);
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
});
