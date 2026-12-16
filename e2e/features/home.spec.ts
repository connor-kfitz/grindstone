import { expect, test } from "@playwright/test";
import { loadDrills } from "../../src/lib/drills";
import { captureEvidence } from "../evidence";

const drills = loadDrills();

test.describe("home", () => {
  test("home-open: the home page shows the app name", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Grindstone" })).toBeVisible();
    await captureEvidence(page, "home", "home-open");
  });

  test("home-drill-list: the home page lists every drill", async ({ page }) => {
    await page.goto("/");
    const list = page.getByRole("list", { name: "Drills" });
    await expect(list.getByRole("link")).toHaveCount(drills.length);
    for (const drill of drills) {
      const link = list.getByRole("link", { name: drill.title });
      await expect(link).toHaveAttribute("href", `/drills/${drill.id}`);
      await expect(link).toContainText(`${drill.difficulty} · ${drill.tags.join(", ")}`, { ignoreCase: true });
    }
    await captureEvidence(page, "home", "home-drill-list");
  });

  test("home-open-drill: clicking a drill opens its page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("list", { name: "Drills" }).getByRole("link", { name: "Sum a range with a step" }).click();
    await expect(page).toHaveURL("/drills/for-loop-range");
    await expect(page.getByRole("heading", { level: 1, name: "Sum a range with a step" })).toBeVisible();
    await captureEvidence(page, "home", "home-open-drill");
  });

  test("home-back-from-drill: All drills returns to the home page", async ({ page }) => {
    await page.goto("/drills/for-loop-range");
    await page.getByRole("link", { name: "All drills" }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("heading", { level: 1, name: "Grindstone" })).toBeVisible();
    await captureEvidence(page, "home", "home-back-from-drill");
  });
});
