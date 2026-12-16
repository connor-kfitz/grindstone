import { spawnSync } from "node:child_process";
import { assessPrScope, maxChangedLines, parseNumstat } from "./pr-scope";

const baseRef = process.env.PR_BASE_REF || "main";
const labels = (process.env.PR_LABELS ?? "").split(",").map((label) => label.trim()).filter(Boolean);

const diff = spawnSync("git", ["diff", "--numstat", "--no-renames", `origin/${baseRef}...HEAD`], { encoding: "utf8" });
if (diff.status !== 0) {
  console.error(`git diff against origin/${baseRef} failed:\n${diff.stderr}`);
  process.exit(1);
}

const report = assessPrScope(parseNumstat(diff.stdout), labels);
console.info(`Changed lines: ${report.changedLines} / ${maxChangedLines}`);
console.info(`Features touched: ${report.features.length === 0 ? "none" : report.features.join(", ")}`);

if (report.problems.length > 0) {
  console.error(`\n${report.problems.join("\n")}`);
  process.exit(1);
}
