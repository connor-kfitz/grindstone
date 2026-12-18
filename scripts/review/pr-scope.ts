import type { PrFileChange, PrScopeReport } from "@/types/review.types";

export const maxChangedLines = 400;
export const largePrLabel = "large-pr";
export const multiFeatureLabel = "multi-feature";

const notCountedForSize = [/^pnpm-lock\.yaml$/];

const featurePaths = [
  /^\.claude\/skills\/verify-grindstone\/features\/(?!README\.md$)([a-z0-9-]+)\.md$/,
  /^e2e\/features\/([a-z0-9-]+)\.spec\.ts$/
];

export function parseNumstat(output: string): PrFileChange[] {
  return output.split("\n").flatMap((line) => {
    const [added, deleted, filePath] = line.split("\t");
    if (!filePath) return [];
    const count = (value: string | undefined) => (value === undefined || value === "-" ? 0 : Number(value));
    return [{ path: filePath, changedLines: count(added) + count(deleted) }];
  });
}

export function featureOf(filePath: string) {
  for (const pattern of featurePaths) {
    const name = pattern.exec(filePath)?.[1];
    if (name) return name;
  }
  return null;
}

export function assessPrScope(changes: PrFileChange[], labels: string[]): PrScopeReport {
  const changedLines = changes
    .filter((change) => !notCountedForSize.some((pattern) => pattern.test(change.path)))
    .reduce((total, change) => total + change.changedLines, 0);
  const features = [...new Set(changes.flatMap((change) => featureOf(change.path) ?? []))].sort();
  const problems: string[] = [];

  if (changedLines > maxChangedLines && !labels.includes(largePrLabel)) {
    problems.push(`Changes ${changedLines} lines (limit ${maxChangedLines}, lockfile not counted). Split it into smaller PRs, or add the \`${largePrLabel}\` label if it can't be split.`);
  }
  if (features.length > 1 && !labels.includes(multiFeatureLabel)) {
    problems.push(`Touches ${features.length} features (${features.join(", ")}). Keep one feature per PR, or add the \`${multiFeatureLabel}\` label for cross-cutting work like feature map upkeep.`);
  }

  return { changedLines, features, problems }
}

export function requiredLabels(changes: PrFileChange[]) {
  const report = assessPrScope(changes, []);
  return [
    ...(report.changedLines > maxChangedLines ? [largePrLabel] : []),
    ...(report.features.length > 1 ? [multiFeatureLabel] : [])
  ];
}

export function featureLineProblem(body: string) {
  const line = body.split("\n").find((candidate) => candidate.startsWith("Feature:"));
  if (!line) return "The PR body has no \"Feature:\" line. Start from .github/pull_request_template.md.";
  if (line.replace("Feature:", "").trim() === "") return "The \"Feature:\" line is empty. Name the feature, or write \"no user-facing feature\".";
  return null;
}
