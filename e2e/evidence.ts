import fs from "node:fs";
import path from "node:path";

import type { Page } from "@playwright/test";

export const evidenceRoot = path.join(process.cwd(), "artifacts", "verify");

export async function captureEvidence(page: Page, feature: string, subFeature: string) {
  const dir = path.join(evidenceRoot, feature);
  fs.mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: path.join(dir, `${subFeature}.png`), fullPage: true });
  fs.writeFileSync(path.join(dir, `${subFeature}.aria.yml`), await page.locator("body").ariaSnapshot());
}
