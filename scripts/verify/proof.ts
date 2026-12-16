import fs from "node:fs";
import path from "node:path";

import type { ProofEntry } from "@/types/review.types";
import { featureFiles, featureName, readFeature, root, subFeatureIds } from "./feature-map";

function existingPath(file: string) {
  return fs.existsSync(file) ? path.relative(root, file).split(path.sep).join("/") : null;
}

export function collectProof(evidenceDir: string): ProofEntry[] {
  return featureFiles().flatMap((file) => {
    const feature = featureName(file);
    return subFeatureIds(readFeature(file)).map((subFeature) => ({
      feature,
      subFeature,
      screenshot: existingPath(path.join(evidenceDir, feature, `${subFeature}.png`)),
      ariaSnapshot: existingPath(path.join(evidenceDir, feature, `${subFeature}.aria.yml`))
    }));
  });
}

export function missingProof(entries: ProofEntry[]) {
  return entries.filter((entry) => entry.screenshot === null || entry.ariaSnapshot === null);
}

function proofCell(file: string | null) {
  return file === null ? "❌ missing" : `✅ \`${file}\``;
}

export function renderProof(entries: ProofEntry[], readSnapshot: (file: string) => string) {
  const rows = entries.map((entry) => `| ${entry.feature} | \`${entry.subFeature}\` | ${proofCell(entry.screenshot)} | ${proofCell(entry.ariaSnapshot)} |`);
  const snapshots = entries.flatMap((entry) =>
    entry.ariaSnapshot === null
      ? []
      : [`<details><summary><code>${entry.subFeature}</code> ARIA snapshot</summary>\n\n\`\`\`yaml\n${readSnapshot(entry.ariaSnapshot).trimEnd()}\n\`\`\`\n\n</details>`]
  );
  const missing = missingProof(entries).length;
  const verdict = missing === 0
    ? `Every sub-feature (${entries.length}) has its screenshot and ARIA snapshot.`
    : `${missing} of ${entries.length} sub-feature(s) are missing proof.`;

  return [
    "## Verification proof",
    "",
    verdict,
    "Screenshots are in the `verification-evidence` artifact of this run.",
    "",
    "| Feature | Sub-feature | Screenshot | ARIA snapshot |",
    "|---|---|---|---|",
    ...rows,
    "",
    ...snapshots
  ].join("\n");
}
