import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { loadDrills } from "../../src/lib/drills";
import { captureEvidence } from "../evidence";

function requireDrill(id: string) {
  const found = loadDrills().find((candidate) => candidate.id === id);
  if (!found) throw new Error(`Drill ${id} not found`);
  return found;
}

const drill = requireDrill("for-loop-range");
const brokenPython = "def sum_range(start, stop, step)\n    return 0\n";

async function openDrill(page: Page) {
  await page.goto("/drills/for-loop-range");
  await expect(page.getByRole("heading", { level: 1, name: drill.title })).toBeVisible();
}

function codeEditor(page: Page) {
  return page.getByRole("group", { name: "Code" });
}

async function editorText(page: Page) {
  return codeEditor(page).locator(".view-lines").evaluate((lines) => (lines as HTMLElement).innerText.replaceAll("\u00a0", " "));
}

async function pasteCode(page: Page, code: string) {
  await codeEditor(page).locator(".view-lines").click();
  await page.keyboard.press("ControlOrMeta+a");
  await codeEditor(page).getByRole("textbox", { name: "Code" }).evaluate((input, text) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", text);
    input.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
  }, code);
}

async function runCode(page: Page, language: "Python" | "TypeScript", code?: string) {
  const toggle = page.getByRole("group", { name: "Language" }).getByRole("button", { name: language, exact: true });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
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

  test("drill-not-found: an unknown drill shows the not-found page", async ({ page }) => {
    await page.goto("/drills/no-such-drill");
    await expect(page.getByText("This page could not be found")).toBeVisible();
    await expect(page.locator("meta[name=\"robots\"][content=\"noindex\"]").first()).toBeAttached();
    await captureEvidence(page, "solve-drill", "drill-not-found");
  });
});
