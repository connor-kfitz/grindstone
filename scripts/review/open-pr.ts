import fs from "node:fs";

import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";

import { featureLineProblem, parseNumstat, requiredLabels } from "./pr-scope";

const usage = "Usage: pnpm pr --title <title> --body-file <file> [--label <name>]... [--base main] [--draft]";

const { values } = parseArgs({
  options: {
    title: { type: "string" },
    "body-file": { type: "string" },
    label: { type: "string", multiple: true },
    base: { type: "string", default: "main" },
    draft: { type: "boolean", default: false }
  }
});

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function run(command: string, args: string[]) {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.status !== 0) fail(`${command} ${args.join(" ")} failed:\n${result.stderr || result.stdout}`);
  return result.stdout.trim();
}

const title = values.title ?? fail(usage);
const bodyFile = values["body-file"] ?? fail(usage);
const base = values.base ?? "main";
const bodyProblem = featureLineProblem(fs.readFileSync(bodyFile, "utf8").replace(/\r\n/g, "\n"));
if (bodyProblem) fail(bodyProblem);

const branch = run("git", ["rev-parse", "--abbrev-ref", "HEAD"]);
if (branch === base) fail(`You are on ${base}. Open PRs from a feature branch.`);
if (run("git", ["status", "--porcelain"]) !== "") fail("The working tree has uncommitted changes. Commit them first.");

run("git", ["fetch", "origin", base]);
const changes = parseNumstat(run("git", ["diff", "--numstat", "--no-renames", `origin/${base}...HEAD`]));
const labels = [...new Set([...requiredLabels(changes), ...(values.label ?? [])])];

run("git", ["push", "--set-upstream", "origin", `HEAD:${branch}`]);

const existing = spawnSync("gh", ["pr", "view", branch, "--json", "url,state"], { encoding: "utf8" });
const open = existing.status === 0 && (JSON.parse(existing.stdout) as { state: string }).state === "OPEN";
const url = open
  ? (JSON.parse(existing.stdout) as { url: string }).url
  : run("gh", ["pr", "create", "--base", base, "--head", branch, "--title", title, "--body-file", bodyFile, ...(values.draft ? ["--draft"] : []), ...labels.flatMap((label) => ["--label", label])]).split("\n").at(-1) ?? "";

if (open && labels.length > 0) run("gh", ["pr", "edit", url, ...labels.flatMap((label) => ["--add-label", label])]);

const applied = (JSON.parse(run("gh", ["pr", "view", url, "--json", "labels"])) as { labels: { name: string }[] }).labels.map((label) => label.name);
const missing = labels.filter((label) => !applied.includes(label));
if (missing.length > 0) fail(`${url} is missing labels: ${missing.join(", ")}`);

console.info(`${open ? "Updated" : "Opened"} ${url}`);
console.info(`Labels: ${applied.length > 0 ? applied.join(", ") : "none needed"}`);
