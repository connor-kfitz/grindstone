import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

export function languageSelect(page: Page) {
  return page.getByRole("combobox", { name: "Language" });
}

export async function pickLanguage(page: Page, label: string) {
  const select = languageSelect(page);
  await select.click();
  await page.getByRole("option", { name: label, exact: true }).click();
  await expect(select).toHaveText(label);
}
