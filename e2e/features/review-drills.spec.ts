import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { draftStorageKey } from "../../src/lib/drafts";
import { loadDrills } from "../../src/lib/drills";
import { emptyProgress, withRun } from "../../src/lib/helpers";
import { progressStorageKey } from "../../src/lib/progress";
import type { ProgressData, RunRecord } from "../../src/types/progress.types";
import type { DrillLanguageId } from "../../src/types/runner.types";
import { codeEditor, editorText, pasteCode } from "../editor";
import { captureEvidence } from "../evidence";
import { languageSelect } from "../language";

const drills = loadDrills();
const drill = drills.find((candidate) => candidate.id === "for-loop-range");
if (!drill) throw new Error("Drill for-loop-range not found");
const { solution, starter } = drill.languages.typescript;
const wrongAnswer = "function sumRange(start: number, stop: number, step: number): number {\n  return -1;\n}\n";

function miss(drillId: string, language: DrillLanguageId, daysAgo: number): RunRecord {
  const at = new Date();
  at.setDate(at.getDate() - daysAgo);
  return { drillId, language, passed: false, counted: true, at }
}

async function seed(page: Page, runs: RunRecord[], drafts: Record<string, string> = {}) {
  const progress = runs.reduce<ProgressData>(withRun, emptyProgress());
  await page.addInitScript(([key, value, saved]) => {
    if (window.localStorage.getItem(key)) return;
    window.localStorage.setItem(key, value);
    for (const [draftKey, code] of Object.entries(saved)) window.localStorage.setItem(draftKey, code);
  }, [progressStorageKey, JSON.stringify(progress), drafts] as const);
}

function reviews(page: Page) {
  return page.getByRole("region", { name: "Reviews" });
}

async function runTests(page: Page, code: string) {
  await pasteCode(page, code);
  await page.getByRole("button", { name: "Run tests" }).click();
}

test.describe("review-drills", () => {
  test("review-none: with nothing missed, the Reviews card is quiet", async ({ page }) => {
    await page.goto("/");
    await expect(reviews(page).getByRole("heading", { name: "No reviews due" })).toBeVisible();
    await expect(reviews(page)).toContainText("Drills you miss come back here for another try.");
    await expect(reviews(page).getByRole("link")).toHaveCount(0);
    await captureEvidence(page, "review-drills", "review-none");
  });

  test("review-scheduled: a miss schedules the drill, and passing right after doesn't move it", async ({ page }) => {
    await page.goto(`/drills/${drill.id}?lang=typescript`);
    await expect.poll(() => editorText(page)).toContain("function sumRange(");
    await page.getByRole("button", { name: "Run tests" }).click();
    await expect(page.getByRole("status")).toHaveText("1 of 3 tests passed");
    await expect(page.getByText(/comes back/)).toHaveCount(0);
    await runTests(page, wrongAnswer);
    await expect(page.getByText("Missed. This drill comes back for review tomorrow.")).toBeVisible();
    await captureEvidence(page, "review-drills", "review-scheduled");
    await runTests(page, solution);
    await expect(page.getByRole("status")).toHaveText("All 3 tests passed");
    await expect(page.getByText("This drill comes back for review tomorrow.", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "All drills" }).click();
    await expect(reviews(page)).toContainText(`Next one tomorrow: ${drill.title} in TypeScript.`);
  });

  test("review-due: due drills are listed oldest first, and removed drills are skipped", async ({ page }) => {
    await seed(page, [miss("no-such-drill", "python", 5), miss("dict-invert", "python", 1), miss(drill.id, "typescript", 3)]);
    await page.goto("/");
    await expect(reviews(page).getByRole("heading", { name: "2 reviews due today" })).toBeVisible();
    const links = reviews(page).getByRole("link");
    await expect(links).toHaveCount(2);
    await expect(links.first()).toHaveAccessibleName(`${drill.title} Review in TypeScript`);
    await expect(links.last()).toContainText("Review in Python");
    await captureEvidence(page, "review-drills", "review-due");
  });

  test("review-start: a review opens in its language with a clean editor, and the old code can come back", async ({ page }) => {
    await seed(page, [miss(drill.id, "python", 2), miss(drill.id, "typescript", 2)], { [draftStorageKey(drill.id, "typescript")]: solution });
    await page.goto("/");
    await reviews(page).getByRole("link", { name: "Review in Python" }).click();
    await expect(page).toHaveURL(`/drills/${drill.id}?lang=python`);
    await expect(languageSelect(page)).toHaveText("Python");
    await page.getByRole("link", { name: "All drills" }).click();
    await reviews(page).getByRole("link", { name: "Review in TypeScript" }).click();
    await expect(page).toHaveURL(`/drills/${drill.id}?lang=typescript`);
    await expect(languageSelect(page)).toHaveText("TypeScript");
    await expect(page.getByText("Due for review")).toBeVisible();
    await expect.poll(async () => (await editorText(page)).trim()).toBe(starter.trim());
    await captureEvidence(page, "review-drills", "review-start");
    await page.getByRole("button", { name: "Undo reset" }).click();
    await expect(page.getByText("Draft saved in this browser.")).toBeVisible();
    await expect(codeEditor(page)).toBeVisible();
    await page.reload();
    await expect.poll(async () => (await editorText(page)).trim()).toBe(solution.trim());
  });

  test("review-advanced: passing a due review moves it to the next interval", async ({ page }) => {
    await seed(page, [miss(drill.id, "typescript", 1)]);
    await page.goto("/");
    await reviews(page).getByRole("link", { name: "Review in TypeScript" }).click();
    await expect(page.getByText("Due for review")).toBeVisible();
    await runTests(page, solution);
    await expect(page.getByText("Review passed. This drill comes back in 3 days.")).toBeVisible();
    await expect(page.getByText("Due for review")).toHaveCount(0);
    await captureEvidence(page, "review-drills", "review-advanced");
    await page.getByRole("link", { name: "All drills" }).click();
    await expect(reviews(page).getByRole("heading", { name: "No reviews due" })).toBeVisible();
    await expect(reviews(page)).toContainText("Next one in 3 days");
  });
});
