import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { loadDrills } from "../../src/lib/drills";
import { drillPath } from "../../src/lib/helpers";
import { codeEditor, editorText, pasteCode } from "../editor";
import { captureEvidence } from "../evidence";
import { languageSelect, pickLanguage } from "../language";

const drills = loadDrills();

function requireDrill(id: string) {
  const found = drills.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`Drill ${id} not found`);
  return found;
}

const drill = requireDrill("for-loop-range");
const path = drillPath(drills, drill);
const classDrill = requireDrill("class-init-fields");
const brokenPython = "def sum_range(start, stop, step)\n    return 0\n";

async function openDrill(page: Page) {
  await page.goto("/drills/for-loop-range");
  await expect(page.getByRole("heading", { level: 1, name: drill.title })).toBeVisible();
}

async function runCode(page: Page, language: "Python" | "TypeScript", code?: string) {
  await pickLanguage(page, language);
  if (code !== undefined) await pasteCode(page, code);
  await page.getByRole("button", { name: "Run tests" }).click();
}

test.describe("solve-drill", () => {
  test("drill-open: the drill page shows the prompt and starter code", async ({ page }) => {
    await openDrill(page);
    await expect(page.getByText(drill.prompt)).toBeVisible();
    await expect.poll(() => editorText(page)).toContain("def sum_range(start, stop, step):");
    await captureEvidence(page, "solve-drill", "drill-open");
  });

  test("drill-open-language: ?lang=typescript opens the drill in TypeScript", async ({ page }) => {
    await page.goto("/drills/for-loop-range?lang=typescript");
    await expect(languageSelect(page)).toHaveText("TypeScript");
    await expect.poll(() => editorText(page)).toContain("function sumRange(");
    await captureEvidence(page, "solve-drill", "drill-open-language");
  });

  test("drill-tab-indents: Tab indents and Esc then Tab leaves the editor", async ({ page }) => {
    await openDrill(page);
    const input = codeEditor(page).getByRole("textbox", { name: "Code" });
    await codeEditor(page).locator(".view-lines").click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Delete");
    await page.keyboard.press("Tab");
    await page.keyboard.type("x");
    await expect.poll(() => editorText(page)).toBe("    x");
    await expect(input).toBeFocused();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Run tests" })).toBeFocused();
    await captureEvidence(page, "solve-drill", "drill-tab-indents");
  });

  test("drill-run-fail: starter code fails with per-test rows", async ({ page }) => {
    await openDrill(page);
    await runCode(page, "TypeScript");
    await expect(page.getByRole("status")).toHaveText("1 of 3 tests passed");
    await expect(page.getByRole("listitem").filter({ hasText: "Fail: sumRange(0, 5, 1)" })).toBeVisible();
    await captureEvidence(page, "solve-drill", "drill-run-fail");
  });

  test("drill-run-pass-typescript: the TypeScript solution passes every test", async ({ page }) => {
    await openDrill(page);
    await runCode(page, "TypeScript", drill.languages.typescript.solution);
    await expect(page.getByRole("status")).toHaveText("All 3 tests passed");
    await captureEvidence(page, "solve-drill", "drill-run-pass-typescript");
  });

  test("drill-run-pass-python: the Python solution passes every test", async ({ page }) => {
    test.setTimeout(90_000);
    await openDrill(page);
    await runCode(page, "Python", drill.languages.python.solution);
    await expect(page.getByRole("status")).toHaveText("All 3 tests passed", { timeout: 60_000 });
    await captureEvidence(page, "solve-drill", "drill-run-pass-python");
  });

  test("drill-path-nav: the page shows the drill's step and links to its neighbours", async ({ page }) => {
    if (!path.previous || !path.next) throw new Error("for-loop-range needs a previous and a next step");
    await openDrill(page);
    await expect(page.getByText(`Loops · Step ${path.step} of ${path.total}`)).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Path" });
    await expect(nav.getByRole("link", { name: new RegExp(`^← Previous · Step ${path.previous.step}`) })).toHaveAttribute("href", `/drills/${path.previous.id}`);
    await expect(nav.getByRole("link", { name: new RegExp(`^Next · Step ${path.next.step}`) })).toContainText(path.next.title);
    await captureEvidence(page, "solve-drill", "drill-path-nav");
    await nav.getByRole("link", { name: new RegExp(`^Next · Step ${path.next.step}`) }).click();
    await expect(page).toHaveURL(`/drills/${path.next.id}`);
    await expect(page.getByRole("heading", { level: 1, name: path.next.title })).toBeVisible();
  });

  test("drill-back-navigation: going back to a drill shows a working editor", async ({ page }) => {
    if (!path.next) throw new Error("for-loop-range needs a next step");
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await openDrill(page);
    await expect.poll(() => editorText(page)).toContain("def sum_range(start, stop, step):");
    await page.getByRole("navigation", { name: "Path" }).getByRole("link", { name: new RegExp(`^Next · Step ${path.next.step}`) }).click();
    await expect(page.getByRole("heading", { level: 1, name: path.next.title })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("heading", { level: 1, name: drill.title })).toBeVisible();
    await expect.poll(() => editorText(page)).toContain("def sum_range(start, stop, step):");
    await pickLanguage(page, "TypeScript");
    await expect.poll(() => editorText(page)).toContain("function sumRange(");
    expect(errors).toEqual([]);
    await captureEvidence(page, "solve-drill", "drill-back-navigation");
  });

  test("drill-next-after-pass: passing every test offers the next step", async ({ page }) => {
    if (!path.next) throw new Error("for-loop-range needs a next step");
    await openDrill(page);
    await runCode(page, "TypeScript", drill.languages.typescript.solution);
    await expect(page.getByRole("status")).toHaveText("All 3 tests passed");
    const next = page.getByRole("link", { name: `Next step: ${path.next.title}` });
    await expect(next).toBeVisible();
    await captureEvidence(page, "solve-drill", "drill-next-after-pass");
    await next.click();
    await expect(page).toHaveURL(`/drills/${path.next.id}`);
  });

  test("drill-run-labelled: a class drill checks the class and names each test", async ({ page }) => {
    await page.goto(`/drills/${classDrill.id}?lang=typescript`);
    await expect(page.getByRole("heading", { level: 1, name: classDrill.title })).toBeVisible();
    await expect.poll(() => editorText(page)).toBe("// Define the Dog class here");
    await page.getByRole("button", { name: "Run tests" }).click();
    await expect(page.getByRole("status")).toHaveText("0 of 2 tests passed");
    await expect(page.getByRole("list", { name: "Tests" }).getByRole("listitem").filter({ hasText: "Dog is not defined" })).toHaveCount(2);
    await runCode(page, "TypeScript", classDrill.languages.typescript.solution);
    await expect(page.getByRole("status")).toHaveText("All 2 tests passed");
    await expect(page.getByRole("listitem").filter({ hasText: "Pass: Dog(\"Rex\", 3) has name \"Rex\" and age 3" })).toBeVisible();
    await captureEvidence(page, "solve-drill", "drill-run-labelled");
  });

  test("drill-run-timeout: an infinite loop is stopped", async ({ page }) => {
    await openDrill(page);
    await runCode(page, "TypeScript", "function sumRange() { while (true) {} }");
    await expect(page.getByRole("status")).toHaveText("Stopped after 5 seconds. Check for an infinite loop.", { timeout: 15_000 });
    await expect(page.getByRole("button", { name: "Run tests" })).toBeEnabled();
    await captureEvidence(page, "solve-drill", "drill-run-timeout");
  });

  test("drill-python-syntax-error: a Python syntax error is marked in the editor", async ({ page }) => {
    test.setTimeout(90_000);
    await openDrill(page);
    await pasteCode(page, brokenPython);
    await expect(codeEditor(page).getByText("Line 1: expected ':'")).toBeVisible({ timeout: 60_000 });
    await expect(codeEditor(page).locator(".squiggly-error")).toHaveCount(1);
    await captureEvidence(page, "solve-drill", "drill-python-syntax-error");
  });

  test("drill-python-syntax-cleared: fixing the error removes the marker", async ({ page }) => {
    test.setTimeout(90_000);
    await openDrill(page);
    await pasteCode(page, brokenPython);
    await expect(codeEditor(page).getByText("Line 1: expected ':'")).toBeVisible({ timeout: 60_000 });
    await pasteCode(page, drill.languages.python.solution);
    await expect(codeEditor(page).getByText(/^Line \d+:/)).toHaveCount(0);
    await expect(codeEditor(page).locator(".squiggly-error")).toHaveCount(0);
    await captureEvidence(page, "solve-drill", "drill-python-syntax-cleared");
  });

  test("drill-load-error: code that doesn't compile reports the error once, with its line", async ({ page }) => {
    await openDrill(page);
    await runCode(page, "TypeScript", "function sumRange(start: number) {\n  return (start;\n}\n");
    await expect(page.getByRole("status")).toHaveText("No tests ran: your code has an error.");
    await expect(page.getByText("Your code stopped on line 2")).toBeVisible();
    await expect(page.getByRole("list", { name: "Tests" }).getByRole("listitem").filter({ hasText: "Not run:" })).toHaveCount(3);
    await captureEvidence(page, "solve-drill", "drill-load-error");
  });

  test("drill-python-error-trimmed: a Python runtime error shows the user's line, not Pyodide internals", async ({ page }) => {
    test.setTimeout(90_000);
    await openDrill(page);
    await runCode(page, "Python", "def sum_range(start, stop, step):\n    print('start', start)\n    return 1 / 0\n");
    await expect(page.getByRole("status")).toHaveText("0 of 3 tests passed", { timeout: 60_000 });
    const firstRow = page.getByRole("list", { name: "Tests" }).getByRole("listitem").first();
    await expect(firstRow).toContainText("Line 3 · ZeroDivisionError: division by zero");
    await expect(firstRow).toContainText("start 0");
    await expect(page.getByText("_pyodide")).toHaveCount(0);
    await captureEvidence(page, "solve-drill", "drill-python-error-trimmed");
  });

  test("drill-draft-restored: code survives a reload", async ({ page }) => {
    await page.goto("/drills/for-loop-range?lang=typescript");
    await pasteCode(page, "function sumRange() { return 42; }\n");
    await expect(page.getByText("Draft saved in this browser.")).toBeVisible();
    await page.reload();
    await expect.poll(() => editorText(page)).toContain("return 42;");
    await page.getByRole("button", { name: "Reset code" }).click();
    await expect.poll(() => editorText(page)).toContain("function sumRange(");
    await expect(page.getByRole("button", { name: "Undo reset" })).toBeVisible();
    await captureEvidence(page, "solve-drill", "drill-draft-restored");
  });

  test("drill-run-shortcut: Ctrl/Cmd+Enter in the editor runs the tests", async ({ page }) => {
    await page.goto("/drills/for-loop-range?lang=typescript");
    await expect.poll(() => editorText(page)).toContain("function sumRange(");
    await codeEditor(page).locator(".view-lines").click();
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(page.getByRole("status")).toHaveText("1 of 3 tests passed");
    await captureEvidence(page, "solve-drill", "drill-run-shortcut");
  });

  test("drill-pass-other-language: passing in one language offers the other", async ({ page }) => {
    await openDrill(page);
    await runCode(page, "TypeScript", drill.languages.typescript.solution);
    await expect(page.getByText("Solved in TypeScript")).toBeVisible();
    await captureEvidence(page, "solve-drill", "drill-pass-other-language");
    await page.getByRole("button", { name: "Now solve it in Python" }).click();
    await expect(languageSelect(page)).toHaveText("Python");
  });

  test("drill-not-found: an unknown drill shows the not-found page", async ({ page }) => {
    await page.goto("/drills/no-such-drill");
    await expect(page.getByText("This page could not be found")).toBeVisible();
    await expect(page.locator("meta[name=\"robots\"][content=\"noindex\"]").first()).toBeAttached();
    await captureEvidence(page, "solve-drill", "drill-not-found");
  });
});
