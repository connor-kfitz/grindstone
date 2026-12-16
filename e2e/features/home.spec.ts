import { expect, test } from "@playwright/test";
import { captureEvidence } from "../evidence";

test.describe("home", () => {
  test("home-open: the home page shows the app name", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Grindstone" })).toBeVisible();
    await captureEvidence(page, "home", "home-open");
  });
});
