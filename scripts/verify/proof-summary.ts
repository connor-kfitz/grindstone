import fs from "node:fs";
import path from "node:path";

import { evidenceDir, root } from "./feature-map";
import { collectProof, missingProof, renderProof } from "./proof";

const entries = collectProof(evidenceDir);
const summary = renderProof(entries, (file) => fs.readFileSync(path.join(root, file), "utf8"));
const stepSummary = process.env.GITHUB_STEP_SUMMARY;

if (stepSummary) fs.appendFileSync(stepSummary, `${summary}\n`);
console.info(summary);

const missing = missingProof(entries);
if (missing.length > 0) {
  console.error(`\nMissing proof for: ${missing.map((entry) => `${entry.feature}/${entry.subFeature}`).join(", ")}. Run \`pnpm verify\` first.`);
  process.exit(1);
}
