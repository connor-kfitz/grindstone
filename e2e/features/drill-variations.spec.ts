import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { loadDrills } from "../../src/lib/drills";
import { emptyProgress, formatValue, withRun } from "../../src/lib/helpers";
import { progressStorageKey } from "../../src/lib/progress";
import { codeEditor, editorText, pasteCode } from "../editor";
import { captureEvidence } from "../evidence";
import { pickLanguage } from "../language";

const drill = loadDrills().find((candidate) => candidate.id === "loop-count-down");
if (!drill) throw new Error("Drill loop-count-down not found");
const [original, second, third] = drill.variations;
if (!original || !second || !third) throw new Error("loop-count-down needs at least three variations");
const thirdResult = `expected ${formatValue(third.tests[0]?.expected ?? null, "typescript")}`;
const total = drill.variations.length;
const { starter } = original.languages.typescript;

async function openDrill(page: Page) {
  await page.goto("/drills/loop-count-down?lang=typescript");
  await expectCode(page, starter);
}

async function expectCode(page: Page, code: string) {
  await expect.poll(async () => (await editorText(page)).trim()).toBe(code.trim());
}

async function newVariation(page: Page) {
  await page.getByRole("button", { name: "New variation", exact: true }).click();
}

async function runTests(page: Page, code: string) {
  await pasteCode(page, code);
  await page.getByRole("button", { name: "Run tests" }).click();
}

test.describe("drill-variations", () => {
  test("variation-original: a drill opens on its original numbers, and only drills with variations offer more", async ({ page }) => {
    await openDrill(page);
    await expect(page.getByText(original.prompt)).toBeVisible();
    await expect(page.getByText(`Variation 1 of ${total}`)).toBeVisible();
    await expect(page.getByRole("button", { name: "New variation" })).toBeEnabled();
    await captureEvidence(page, "drill-variations", "variation-original");
    await page.goto("/drills/for-loop-range");
    await expect(page.getByRole("button", { name: "Run tests" })).toBeVisible();
    await expect(page.getByRole("button", { name: "New variation" })).toHaveCount(0);
  });

  test("variation-new: New variation changes the prompt and tests, and a reload keeps them", async ({ page }) => {
    await openDrill(page);
    await newVariation(page);
    await newVariation(page);
    await expect(page.getByText(third.prompt)).toBeVisible();
    await expect(page.getByText(`Variation 3 of ${total}`)).toBeVisible();
    const firstRow = page.getByRole("list", { name: "Tests" }).getByRole("listitem").first();
    await expect(firstRow).toContainText(thirdResult);
    await page.reload();
    await expect(page.getByText(third.prompt)).toBeVisible();
    await expect(firstRow).toContainText(thirdResult);
    await captureEvidence(page, "drill-variations", "variation-new");
  });

  test("variation-draft: each variation keeps its own draft, and a new one can be undone", async ({ page }) => {
    await openDrill(page);
    await pasteCode(page, original.languages.typescript.solution);
    await expect(page.getByText("Draft saved in this browser.")).toBeVisible();
    await newVariation(page);
    await expectCode(page, starter);
    await expect(page.getByText("New variation, with the starter code.")).toBeVisible();
    await captureEvidence(page, "drill-variations", "variation-draft");
    await page.getByRole("button", { name: "Undo new variation" }).click();
    await expect(page.getByText(original.prompt)).toBeVisible();
    await expectCode(page, original.languages.typescript.solution);
    await newVariation(page);
    await pasteCode(page, second.languages.typescript.solution);
    await expect(page.getByRole("button", { name: "Undo new variation" })).toHaveCount(0);
    await page.reload();
    await expect(page.getByText(second.prompt)).toBeVisible();
    await expectCode(page, second.languages.typescript.solution);
    await page.getByRole("button", { name: "Reset code" }).click();
    await page.getByRole("button", { name: "Undo reset" }).click();
    await expect(page.getByText(second.prompt)).toBeVisible();
    await expectCode(page, second.languages.typescript.solution);
  });

  test("variation-results: results stay with their variation, and old code misses on a new one", async ({ page }) => {
    await openDrill(page);
    await runTests(page, original.languages.typescript.solution);
    await expect(page.getByRole("status")).toHaveText("All 4 tests passed");
    await newVariation(page);
    await expect(page.getByRole("status")).toHaveText("Not run yet. Run the tests to check your code.");
    await expect(page.getByText("Solved in TypeScript", { exact: true })).toHaveCount(0);
    await runTests(page, original.languages.typescript.solution);
    await expect(page.getByRole("status")).toHaveText(/^[0-3] of 4 tests passed$/);
    await expect(page.getByText("Missed. This drill comes back for review tomorrow.")).toBeVisible();
    await captureEvidence(page, "drill-variations", "variation-results");
    await runTests(page, second.languages.typescript.solution);
    await expect(page.getByRole("status")).toHaveText("All 4 tests passed");
  });

  test("variation-solution: the reference solution matches the variation and closes when it changes", async ({ page }) => {
    await openDrill(page);
    await newVariation(page);
    for (const answer of ["[7]", "[8]"]) {
      await runTests(page, starter.replace("return []", `return ${answer}`));
      await expect(page.getByRole("status")).toHaveText("0 of 4 tests passed");
      await expect(page.getByText("Code changed since this run.")).toHaveCount(0);
    }
    const solution = page.getByRole("group").filter({ hasText: "Stuck? Show a reference solution" });
    await solution.getByText("Stuck? Show a reference solution").click();
    await expect(solution.locator("pre")).toBeVisible();
    await expect(solution.locator("pre")).toHaveText(second.languages.typescript.solution);
    await captureEvidence(page, "drill-variations", "variation-solution");
    await newVariation(page);
    await expect(solution.locator("pre")).toBeHidden();
    await expect(solution.locator("pre")).toHaveText(third.languages.typescript.solution);
  });

  test("variation-review: a due review opens on a new variation, and both languages share it", async ({ page }) => {
    const at = new Date();
    at.setDate(at.getDate() - 2);
    const progress = withRun(emptyProgress(), { drillId: drill.id, language: "typescript", passed: false, counted: true, at });
    await page.addInitScript(([key, value]) => {
      if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, value);
    }, [progressStorageKey, JSON.stringify(progress)] as const);
    await page.goto("/");
    await page.getByRole("link", { name: "Review in TypeScript" }).click();
    await expect(page.getByText(second.prompt)).toBeVisible();
    await expect(page.getByText(`Variation 2 of ${total}`)).toBeVisible();
    await expect(page.getByText("Due for review")).toBeVisible();
    await expectCode(page, starter);
    await expect(codeEditor(page).locator(".line-numbers").first()).toHaveCSS("position", "absolute");
    await captureEvidence(page, "drill-variations", "variation-review");
    await page.reload();
    await expect(page.getByText(second.prompt)).toBeVisible();
    await runTests(page, second.languages.typescript.solution);
    await expect(page.getByText("Review passed. This drill comes back in 3 days.")).toBeVisible();
    await pickLanguage(page, "Python");
    await expect(page.getByText(second.prompt)).toBeVisible();
  });
});
