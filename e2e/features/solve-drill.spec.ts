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

async function openDrill(page: Page) {
  await page.goto("/drills/for-loop-range");
  await expect(page.getByRole("heading", { level: 1, name: drill.title })).toBeVisible();
}

async function runCode(page: Page, language: "Python" | "TypeScript", code?: string) {
  await page.getByRole("radiogroup", { name: "Language" }).getByText(language, { exact: true }).click();
  await expect(page.getByRole("radio", { name: language })).toBeChecked();
  if (code !== undefined) await page.getByRole("textbox", { name: "Code" }).fill(code);
  await page.getByRole("button", { name: "Run tests" }).click();
}

test.describe("solve-drill", () => {
  test("drill-open: the drill page shows the prompt and starter code", async ({ page }) => {
    await openDrill(page);
    await expect(page.getByText(drill.prompt)).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Code" })).toHaveValue(/def sum_range/);
    await captureEvidence(page, "solve-drill", "drill-open");
  });

  test("drill-tab-indents: Tab indents and Esc then Tab leaves the code box", async ({ page }) => {
    await openDrill(page);
    const code = page.getByRole("textbox", { name: "Code" });
    await code.fill("");
    await code.press("Tab");
    await code.pressSequentially("x");
    await expect(code).toHaveValue("    x");
    await expect(code).toBeFocused();
    await code.press("Escape");
    await code.press("Tab");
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

  test("drill-not-found: an unknown drill shows the not-found page", async ({ page }) => {
    await page.goto("/drills/no-such-drill");
    await expect(page.getByText("This page could not be found")).toBeVisible();
    await expect(page.locator("meta[name=\"robots\"][content=\"noindex\"]").first()).toBeAttached();
    await captureEvidence(page, "solve-drill", "drill-not-found");
  });
});
