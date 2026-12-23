import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { draftStorageKey, variationStorageKey } from "../../src/lib/drafts";
import { loadDrills } from "../../src/lib/drills";
import { dateKey, emptyProgress, flashDrills, flashSessionSize, withRun } from "../../src/lib/helpers";
import { parseProgress, progressStorageKey } from "../../src/lib/progress";
import type { ProgressData, RunRecord } from "../../src/types/progress.types";
import { editorText, pasteCode } from "../editor";
import { captureEvidence } from "../evidence";
import { languageSelect, pickLanguage } from "../language";

const drills = loadDrills();
const [first, second] = flashDrills(drills, emptyProgress(), "typescript", new Date());
if (!first || !second) throw new Error("Flash mode needs at least two drills");
const { starter, solution } = first.languages.typescript;

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function run(drillId: string, passed: boolean, days: number): RunRecord {
  return { drillId, language: "typescript", passed, counted: true, at: daysAgo(days) }
}

async function seed(page: Page, items: Record<string, string>) {
  await page.addInitScript((entries) => {
    if (window.localStorage.getItem("seeded")) return;
    window.localStorage.setItem("seeded", "yes");
    for (const [key, value] of Object.entries(entries)) window.localStorage.setItem(key, value);
  }, items);
}

async function readItem(page: Page, key: string) {
  return page.evaluate((name) => window.localStorage.getItem(name), key);
}

async function savedProgress(page: Page) {
  return parseProgress(await readItem(page, progressStorageKey));
}

function clock(page: Page) {
  return page.getByRole("timer", { name: "Time left" });
}

function title(page: Page) {
  return page.getByRole("heading", { level: 1 });
}

async function expectRunning(page: Page) {
  await expect(page.getByText("Time left", { exact: true })).toBeVisible();
  await expect(clock(page)).toHaveText(/^(1:00|0:5\d)$/);
}

async function startSession(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await page.goto("/flash");
  await pickLanguage(page, "TypeScript");
  await page.getByRole("button", { name: "Start" }).click();
  await expectRunning(page);
}

async function runTests(page: Page, code: string) {
  await pasteCode(page, code);
  await page.getByRole("button", { name: "Run tests" }).click();
}

test.describe("flash-mode", () => {
  test("flash-open: the home page links to flash mode, which explains the rules and asks for a language", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Flash mode" }).click();
    await expect(page).toHaveURL("/flash");
    await expect(title(page)).toHaveText("Flash mode");
    await expect(page.getByText(`${flashSessionSize} drills, 60 seconds each.`)).toBeVisible();
    await expect(languageSelect(page)).toHaveText("Python");
    await expect(page.getByRole("button", { name: "Start" })).toBeEnabled();
    await captureEvidence(page, "flash-mode", "flash-open");
  });

  test("flash-pass: a failed run can be fixed in time, and only the pass is recorded", async ({ page }) => {
    await startSession(page);
    await expect(title(page)).toHaveText(first.title);
    await expect.poll(async () => (await editorText(page)).trim()).toBe(starter.trim());
    await runTests(page, starter.replace("return []", "return [7]"));
    await expect(page.getByRole("status")).toHaveText("0 of 3 tests passed");
    await expect(page.getByText("Time left", { exact: true })).toBeVisible();
    await page.clock.fastForward(20_000);
    await runTests(page, solution);
    await expect(page.getByText(/^Solved in [2-5]\d seconds$/)).toBeVisible();
    const next = page.getByRole("button", { name: "Next drill" });
    await expect(next).toBeFocused();
    const stoppedAt = await clock(page).textContent();
    await page.clock.fastForward(120_000);
    await expect(clock(page)).toHaveText(stoppedAt ?? "");
    await captureEvidence(page, "flash-mode", "flash-pass");
    const progress = await savedProgress(page);
    expect(progress.drills[first.id]?.typescript).toMatchObject({ attempts: 1, passed: true });
    expect(progress.days).toEqual({ [dateKey(new Date())]: 1 });
    expect(progress.reviews).toEqual({});
    await next.click();
    await expect(title(page)).toHaveText(second.title);
    await expectRunning(page);
  });

  test("flash-timeout: when time runs out the drill is missed, the editor locks and the session waits", async ({ page }) => {
    await startSession(page);
    await page.clock.fastForward(30_000);
    await expect(page.getByText("30 seconds left")).toBeAttached();
    await page.clock.fastForward(20_000);
    await expect(page.getByText("10 seconds left")).toBeAttached();
    await page.clock.fastForward(10_000);
    const outcome = page.getByText("Time's up. This drill comes back for review tomorrow.");
    await expect(outcome).toBeFocused();
    await expect(clock(page)).toHaveText("0:00");
    await expect(page.getByRole("button", { name: "Run tests" })).toBeDisabled();
    await pasteCode(page, solution);
    await expect.poll(async () => (await editorText(page)).trim()).toBe(starter.trim());
    await page.getByText("Show a reference solution").click();
    await expect(page.locator("details pre")).toHaveText(solution);
    await page.clock.fastForward(600_000);
    await expect(title(page)).toHaveText(first.title);
    await captureEvidence(page, "flash-mode", "flash-timeout");
    const progress = await savedProgress(page);
    expect(progress.reviews[first.id]?.typescript).toMatchObject({ step: 0 });
    expect(progress.drills).toEqual({});
    expect(progress.days).toEqual({});
    await page.getByRole("button", { name: "Next drill" }).click();
    await expect(title(page)).toHaveText(second.title);
    await expectRunning(page);
  });

  test("flash-last-second: a run started before time ran out still counts", async ({ page }) => {
    await startSession(page);
    await page.getByRole("button", { name: "Run tests" }).click();
    await expect(page.getByRole("status")).toHaveText("1 of 3 tests passed");
    await pasteCode(page, `const until = Date.now() + 4000;\nwhile (Date.now() < until);\n${solution}`);
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
    const left = Number((await clock(page).textContent())?.split(":")[1]);
    await page.clock.fastForward((left - 3) * 1000);
    await expect(clock(page)).toHaveText(/^0:0[23]$/);
    await page.getByRole("button", { name: "Run tests" }).click();
    await expect(page.getByText("Running tests…")).toBeVisible();
    await page.clock.fastForward(3500);
    await expect(page.getByText("Time's up. Finishing your last run…")).toBeVisible();
    await expect(page.getByRole("button", { name: "Next drill" })).toHaveCount(0);
    await expect(page.getByText(/^Solved in (57|58|59|60) seconds$/)).toBeVisible({ timeout: 15_000 });
    await captureEvidence(page, "flash-mode", "flash-last-second");
    expect((await savedProgress(page)).reviews).toEqual({});
  });

  test("flash-order: due reviews come first, then solved drills, then new ones", async ({ page }) => {
    const progress = [run("string-palindrome", true, 2), run("dict-invert", false, 2), run("list-chunk", false, 4)].reduce<ProgressData>(withRun, emptyProgress());
    await seed(page, { [progressStorageKey]: JSON.stringify(progress) });
    await startSession(page);
    const expected = ["list-chunk", "dict-invert", "string-palindrome", first.id].map((id) => drills.find((drill) => drill.id === id)?.title ?? "");
    for (const [index, name] of expected.entries()) {
      await expect(title(page)).toHaveText(name);
      if (index === 0) await captureEvidence(page, "flash-mode", "flash-order");
      await expectRunning(page);
      await page.clock.fastForward(60_000);
      await page.getByRole("button", { name: "Next drill" }).click();
    }
  });

  test("flash-summary: the session ends with what passed and what was missed, each linking to its drill", async ({ page }) => {
    await startSession(page);
    await runTests(page, solution);
    await page.getByRole("button", { name: "Next drill" }).click();
    for (let position = 2; position <= flashSessionSize; position++) {
      await expect(page.getByText(`Drill ${position} of ${flashSessionSize} ·`)).toBeVisible();
      await expectRunning(page);
      await page.clock.fastForward(60_000);
      await page.getByRole("button", { name: position === flashSessionSize ? "See results" : "Next drill" }).click();
    }
    await expect(title(page)).toHaveText(`1 of ${flashSessionSize} passed`);
    const links = page.getByRole("list", { name: "Session results" }).getByRole("link");
    await expect(links).toHaveCount(flashSessionSize);
    await expect(links.first()).toHaveAccessibleName(new RegExp(`^${first.title} Passed in \\d+ seconds? Practice$`));
    await expect(links.nth(1)).toHaveAccessibleName(`${second.title} Missed, time ran out Practice`);
    await captureEvidence(page, "flash-mode", "flash-summary");
    await links.nth(1).click();
    await expect(page).toHaveURL(`/drills/${second.id}?lang=typescript`);
    await page.goBack();
    await expect(title(page)).toHaveText(`1 of ${flashSessionSize} passed`);
    await page.getByRole("link", { name: "Done" }).click();
    await expect(page.getByRole("region", { name: "Reviews" })).toContainText("Next one tomorrow");
    await page.getByRole("link", { name: "Flash mode" }).click();
    await expect(title(page)).toHaveText("Flash mode");
  });

  test("flash-drafts: flash mode shows another variation and leaves the drill page's draft and variation alone", async ({ page }) => {
    const drill = drills.find((candidate) => candidate.id === "loop-count-down");
    const shown = drill?.variations[1];
    if (!drill || !shown) throw new Error("loop-count-down needs variations");
    const draftKey = draftStorageKey(drill.id, "typescript", shown.variation);
    const draft = "function mine() {}\n";
    await seed(page, {
      [progressStorageKey]: JSON.stringify(withRun(emptyProgress(), run(drill.id, false, 2))),
      [variationStorageKey(drill.id)]: shown.variation,
      [draftKey]: draft
    });
    await startSession(page);
    await expect(title(page)).toHaveText(drill.title);
    await expect.poll(async () => (await editorText(page)).trim()).toBe(shown.languages.typescript.starter.trim());
    const prompt = await page.locator("header p").last().textContent();
    const flashed = drill.variations.find((entry) => entry.prompt === prompt);
    expect(flashed).toBeDefined();
    expect(flashed?.variation).not.toBe(shown.variation);
    await runTests(page, flashed?.languages.typescript.solution ?? "");
    await expect(page.getByText(/^Solved in \d+ seconds?$/)).toBeVisible();
    await captureEvidence(page, "flash-mode", "flash-drafts");
    expect(await readItem(page, draftKey)).toBe(draft);
    expect(await readItem(page, variationStorageKey(drill.id))).toBe(shown.variation);
    expect((await savedProgress(page)).reviews[drill.id]?.typescript).toMatchObject({ step: 1 });
  });

  test("flash-python-ready: the clock waits until Python has loaded", async ({ page }) => {
    test.setTimeout(90_000);
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.context().route("**/pyodide/**", async (route) => {
      await held;
      await route.continue();
    });
    await page.clock.install();
    await page.goto("/flash");
    await page.getByRole("button", { name: "Start" }).click();
    await expect(page.getByText("The clock starts when Python is ready.")).toBeVisible();
    await page.clock.fastForward(120_000);
    await expect(clock(page)).toHaveText("1:00");
    await expect(page.getByRole("button", { name: "Run tests" })).toBeDisabled();
    await captureEvidence(page, "flash-mode", "flash-python-ready");
    release();
    await expect(page.getByText("Time left", { exact: true })).toBeVisible({ timeout: 60_000 });
    await runTests(page, first.languages.python.solution);
    await expect(page.getByText(/^Solved in \d+ seconds?$/)).toBeVisible();
  });

  test("flash-leave: leaving or reloading ends the session and keeps finished drills", async ({ page }) => {
    await startSession(page);
    await runTests(page, solution);
    await page.getByRole("button", { name: "Next drill" }).click();
    await expectRunning(page);
    await page.getByRole("link", { name: "Home" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Grindstone" })).toBeVisible();
    await page.clock.fastForward(120_000);
    await page.goBack();
    await expect(title(page)).toHaveText("Flash mode");
    await captureEvidence(page, "flash-mode", "flash-leave");
    await page.getByRole("button", { name: "Start" }).click();
    await expectRunning(page);
    await page.reload();
    await expect(title(page)).toHaveText("Flash mode");
    const progress = await savedProgress(page);
    expect(Object.keys(progress.drills)).toEqual([first.id]);
    expect(progress.reviews).toEqual({});
  });
});
