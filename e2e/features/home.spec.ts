import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { loadDrills } from "../../src/lib/drills";
import { drillBadges, drillTopics, emptyProgress, withProblemRun, withRun } from "../../src/lib/helpers";
import { loadProblems } from "../../src/lib/problems";
import { progressStorageKey } from "../../src/lib/progress";
import type { ProgressData, RunRecord } from "../../src/types/progress.types";
import { pasteCode } from "../editor";
import { captureEvidence } from "../evidence";
import { languageSelect, pickLanguage } from "../language";

const drills = loadDrills();
const rangeDrill = drills.find((drill) => drill.id === "for-loop-range");
if (!rangeDrill) throw new Error("Drill for-loop-range not found");
const firstDrill = drills[0];
if (!firstDrill) throw new Error("No drills found");

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function seedProgress(page: Page, runs: Omit<RunRecord, "at" | "counted">[], daysBack = 0) {
  const progress = runs.reduce<ProgressData>((next, run, index) => withRun(next, { ...run, counted: true, at: daysAgo(Math.max(daysBack - index, 0)) }), emptyProgress());
  return page.addInitScript(([key, value]) => {
    if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, value);
  }, [progressStorageKey, JSON.stringify(progress)] as const);
}

const problems = loadProblems();
const bank = problems.find((problem) => problem.id === "bank-system");
if (!bank) throw new Error("Problem bank-system not found");

function problemsSection(page: Page) {
  return page.getByRole("region", { name: "Problems" });
}

function drillsSection(page: Page) {
  return page.getByRole("region", { name: "Drills" });
}

function topicToggle(page: Page, label: string) {
  return page.getByRole("button", { name: new RegExp(`^${label}:`) });
}

test.describe("home", () => {
  test("home-open: the home page shows the app name", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Grindstone" })).toBeVisible();
    await captureEvidence(page, "home", "home-open");
  });

  test("home-brand: the header shows the pixel grindstone and the page links its icons", async ({ page }) => {
    await page.goto("/");
    const logo = page.locator("svg[data-slot='brand-mark']");
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute("shape-rendering", "crispEdges");
    const icons = await page.locator("head link[rel='icon'], head link[rel='apple-touch-icon']").evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
    expect(icons.map((href) => href.split("?")[0]).sort()).toEqual(["/apple-icon.png", "/favicon.ico", "/icon.svg"]);
    for (const href of icons) {
      const response = await page.request.get(href);
      expect(response.status(), href).toBe(200);
      expect(response.headers()["content-type"], href).toMatch(/^image\//);
    }
    await captureEvidence(page, "home", "home-brand");
  });

  test("home-drill-list: the home page lists every drill under its topic", async ({ page }) => {
    await page.goto("/");
    await expect(drillsSection(page).getByRole("link")).toHaveCount(drills.length);
    for (const { topic, label } of drillTopics) {
      const topicDrills = drills.filter((drill) => drill.topic === topic);
      const list = drillsSection(page).getByRole("list", { name: new RegExp(`^${label}`) });
      await expect(list.getByRole("link")).toHaveCount(topicDrills.length);
      await expect(list.getByRole("link")).toContainText(topicDrills.map((drill) => drill.title));
      for (const drill of topicDrills) {
        const link = list.getByRole("link", { name: drill.title });
        await expect(link).toHaveAttribute("href", `/drills/${drill.id}`);
        await expect(link).toContainText(`Step ${drill.step}`);
        await expect(link.locator("[data-slot=badge]")).toHaveText(drillBadges(drill));
        await expect(link).toContainText("Python not solved");
      }
    }
    await captureEvidence(page, "home", "home-drill-list");
  });

  test("home-open-drill: clicking a drill opens its page", async ({ page }) => {
    await page.goto("/");
    await drillsSection(page).getByRole("link", { name: rangeDrill.title }).click();
    await expect(page).toHaveURL("/drills/for-loop-range");
    await expect(page.getByRole("heading", { level: 1, name: rangeDrill.title })).toBeVisible();
    await captureEvidence(page, "home", "home-open-drill");
  });

  test("home-back-from-drill: All drills returns to the home page", async ({ page }) => {
    await page.goto("/drills/for-loop-range");
    await page.getByRole("link", { name: "All drills" }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("heading", { level: 1, name: "Grindstone" })).toBeVisible();
    await captureEvidence(page, "home", "home-back-from-drill");
  });

  test("home-start-here: a new visitor is pointed at step 1 of the loops path", async ({ page }) => {
    await page.goto("/");
    const card = page.getByRole("region", { name: "Start here" });
    await expect(card.getByText(firstDrill.title)).toBeVisible();
    await expect(card.getByRole("link", { name: "Start in Python" })).toHaveAttribute("href", `/drills/${firstDrill.id}?lang=python`);
    await expect(page.getByRole("region", { name: "Activity" })).toContainText("0 day streak");
    await expect(page.getByRole("region", { name: "Activity" }).getByRole("progressbar")).toHaveCount(2);
    for (const bar of await page.getByRole("region", { name: "Activity" }).getByRole("progressbar").all()) await expect(bar).toHaveAttribute("aria-valuetext", `0 of ${drills.length} drills`);
    await captureEvidence(page, "home", "home-start-here");
  });

  test("home-progress-recorded: solving a drill shows up on the home page", async ({ page }) => {
    await page.goto("/drills/for-loop-range");
    await pickLanguage(page, "TypeScript");
    await pasteCode(page, rangeDrill.languages.typescript.solution);
    await page.getByRole("button", { name: "Run tests" }).click();
    await expect(page.getByRole("status")).toHaveText("All 3 tests passed");

    await page.getByRole("link", { name: "All drills" }).click();
    const card = page.getByRole("region", { name: "Continue where you left off" });
    await expect(card.getByText(rangeDrill.title)).toBeVisible();
    await expect(card.getByRole("link", { name: "Continue in Python" })).toHaveAttribute("href", "/drills/for-loop-range?lang=python");
    await expect(page.getByRole("region", { name: "Activity" })).toContainText("1 day streak");
    await expect(drillsSection(page).getByRole("link", { name: rangeDrill.title })).toContainText("TypeScript solved");
    await expect(topicToggle(page, "Loops")).toHaveAccessibleName(/Python 0, TypeScript 1$/);
    await captureEvidence(page, "home", "home-progress-recorded");
  });

  test("home-continue-language: Continue opens the drill in the language left unsolved", async ({ page }) => {
    await seedProgress(page, [{ drillId: "dict-invert", language: "typescript", passed: false }]);
    await page.goto("/");
    await page.getByRole("region", { name: "Continue where you left off" }).getByRole("link", { name: "Continue in TypeScript" }).click();
    await expect(page).toHaveURL("/drills/dict-invert?lang=typescript");
    await expect(languageSelect(page)).toHaveText("TypeScript");
    await captureEvidence(page, "home", "home-continue-language");
  });

  test("home-activity: the streak and heatmap reflect recent days", async ({ page }) => {
    const run = { drillId: "for-loop-range", language: "python" as const, passed: true }
    await seedProgress(page, [run, run, run], 2);
    await page.goto("/");
    const activity = page.getByRole("region", { name: "Activity" });
    await expect(activity).toContainText("3 day streak");
    await expect(activity.getByRole("img")).toHaveAccessibleName(/^3 practice runs on 3 days in the last 16 weeks$/);
    await captureEvidence(page, "home", "home-activity");
  });

  test("home-random-drill: Random drill opens a drill page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /^Random (unsolved )?drill$/ }).click();
    await expect(page).toHaveURL(/\/drills\/[a-z0-9-]+$/);
    await expect(page.getByRole("link", { name: "All drills" })).toBeVisible();
    await captureEvidence(page, "home", "home-random-drill");
  });

  test("home-filter-topic: a topic card filters the list to that topic", async ({ page }) => {
    const loops = drills.filter((drill) => drill.topic === "loops");
    await page.goto("/");
    await topicToggle(page, "Loops").click();
    await expect(topicToggle(page, "Loops")).toHaveAttribute("aria-pressed", "true");
    await expect(drillsSection(page).getByRole("link")).toHaveCount(loops.length);
    await expect(drillsSection(page).getByRole("heading", { level: 3 })).toHaveCount(1);
    await expect(drillsSection(page).getByRole("heading", { level: 3 })).toContainText("Loops");
    await expect(drillsSection(page).getByRole("status")).toHaveText(`${loops.length} of ${drills.length} drills`);
    await captureEvidence(page, "home", "home-filter-topic");
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(drillsSection(page).getByRole("link")).toHaveCount(drills.length);
  });

  test("home-filter-url: filters live in the URL and survive a reload", async ({ page }) => {
    const loops = drills.filter((drill) => drill.topic === "loops");
    await page.goto("/");
    await topicToggle(page, "Loops").click();
    await expect(page).toHaveURL("/?topic=loops");
    await page.reload();
    await expect(topicToggle(page, "Loops")).toHaveAttribute("aria-pressed", "true");
    await expect(drillsSection(page).getByRole("link")).toHaveCount(loops.length);
    await expect(page.getByRole("button", { name: /^Random (unsolved )?loops drill$/ })).toBeVisible();
    await captureEvidence(page, "home", "home-filter-url");
  });

  test("home-path-rail: each topic is a numbered path with the next step marked", async ({ page }) => {
    await seedProgress(page, [
      { drillId: "loop-range-basic", language: "python", passed: true },
      { drillId: "loop-range-basic", language: "typescript", passed: true }
    ]);
    await page.goto("/");
    const loops = drillsSection(page).getByRole("list", { name: /^Loops/ });
    const second = drills.find((drill) => drill.topic === "loops" && drill.step === 2);
    if (!second) throw new Error("loops needs a step 2");
    await expect(loops.locator("a[aria-current=step]")).toHaveCount(1);
    await expect(loops.locator("a[aria-current=step]")).toContainText(second.title);
    await captureEvidence(page, "home", "home-path-rail");
  });

  test("home-filter-difficulty: the Difficulty filter shows only that difficulty", async ({ page }) => {
    const medium = drills.filter((drill) => drill.difficulty === "medium");
    await page.goto("/");
    await page.getByRole("group", { name: "Difficulty" }).getByRole("button", { name: "Medium" }).click();
    await expect(drillsSection(page).getByRole("link")).toHaveCount(medium.length);
    for (const drill of medium) await expect(drillsSection(page).getByRole("link", { name: drill.title })).toBeVisible();
    await captureEvidence(page, "home", "home-filter-difficulty");
  });

  test("home-filter-status: the Status filter splits solved and unsolved drills", async ({ page }) => {
    await seedProgress(page, [
      { drillId: "for-loop-range", language: "python", passed: true },
      { drillId: "for-loop-range", language: "typescript", passed: true }
    ]);
    await page.goto("/");
    const status = page.getByRole("group", { name: "Status" });
    await status.getByRole("button", { name: "Unsolved" }).click();
    await expect(drillsSection(page).getByRole("link")).toHaveCount(drills.length - 1);
    await status.getByRole("button", { name: "Solved", exact: true }).click();
    await expect(drillsSection(page).getByRole("link")).toHaveCount(1);
    await expect(drillsSection(page).getByRole("link", { name: rangeDrill.title })).toContainText("Python solved");
    await captureEvidence(page, "home", "home-filter-status");
  });

  test("home-filter-empty: filters that match nothing offer to clear them", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("group", { name: "Status" }).getByRole("button", { name: "Solved", exact: true }).click();
    await expect(drillsSection(page).getByText("No drills match these filters.")).toBeVisible();
    await captureEvidence(page, "home", "home-filter-empty");
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(drillsSection(page).getByRole("link")).toHaveCount(drills.length);
  });

  test("home-problems: the Problems section lists every problem with its level progress", async ({ page }) => {
    await page.goto("/");
    const section = problemsSection(page);
    await expect(section.getByRole("link")).toHaveCount(problems.length);
    for (const problem of problems) {
      const card = section.getByRole("link", { name: new RegExp(`^${problem.title}`) });
      await expect(card).toHaveAttribute("href", `/problems/${problem.id}`);
      await expect(card).toContainText(`${problem.levels.length} levels`);
      await expect(card.getByRole("progressbar")).toHaveCount(2);
      for (const bar of await card.getByRole("progressbar").all()) await expect(bar).toHaveAttribute("aria-valuetext", /: Not started$/);
    }
    await captureEvidence(page, "home", "home-problems");
  });

  test("home-problem-progress: a passed level shows on the problem's card", async ({ page }) => {
    const progress = withProblemRun(emptyProgress(), { problemId: bank.id, language: "typescript", level: 1, passed: true, counted: true, at: new Date() });
    await page.addInitScript(([key, value]) => {
      if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, value);
    }, [progressStorageKey, JSON.stringify(progress)] as const);
    await page.goto("/");
    const card = problemsSection(page).getByRole("link", { name: new RegExp(`^${bank.title}`) });
    await expect(card.getByRole("progressbar", { name: "TypeScript" })).toHaveAttribute("aria-valuetext", `TypeScript: Level 2 of ${bank.levels.length}`);
    await expect(card.getByRole("progressbar", { name: "Python" })).toHaveAttribute("aria-valuetext", "Python: Not started");
    await expect(drillsSection(page).getByRole("status")).toHaveText(new RegExp(`^${drills.length} drills in`));
    await captureEvidence(page, "home", "home-problem-progress");
  });

  test("home-open-problem: clicking a problem opens it, and Home comes back", async ({ page }) => {
    await page.goto("/");
    await problemsSection(page).getByRole("link", { name: new RegExp(`^${bank.title}`) }).click();
    await expect(page).toHaveURL(`/problems/${bank.id}`);
    await expect(page.getByRole("heading", { level: 1, name: bank.title })).toBeVisible();
    await captureEvidence(page, "home", "home-open-problem");
    await page.getByRole("link", { name: "Home" }).click();
    await expect(page).toHaveURL("/");
    await expect(problemsSection(page)).toBeVisible();
  });
});
