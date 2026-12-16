import fs from "node:fs";

import { chromium } from "@playwright/test";
import { loadDrills } from "../../src/lib/drills.ts";

const port = 3100;
const problems = [];

if (!fs.existsSync(chromium.executablePath())) {
  problems.push("Playwright Chromium is not installed. Run: pnpm exec playwright install chromium");
}

try {
  const drills = loadDrills();
  console.log(`ok   ${drills.length} drill file(s) are valid`);
} catch (error) {
  problems.push(`Drill files are invalid:\n${error.message}`);
}

try {
  const response = await fetch(`http://localhost:${port}/`);
  console.log(`ok   a server is already running on port ${port} (HTTP ${response.status}); pnpm verify will reuse it`);
} catch {
  console.log(`ok   nothing on port ${port}; pnpm verify will start the dev server itself`);
}

if (problems.length > 0) {
  for (const problem of problems) console.error(`FAIL ${problem}`);
  process.exit(1);
}

console.log("ok   ready to verify");
