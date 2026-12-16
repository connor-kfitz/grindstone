import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { spawnSync } from "node:child_process";
import { projectDir, readHookInput } from "./read-hook-input.mjs";

const lastPassingFingerprintFile = path.join(projectDir, "node_modules", ".cache", "grindstone", "last-passing-check");
const outputTailLength = 6000;

function git(args) {
  return spawnSync("git", args, { cwd: projectDir, encoding: "utf8" }).stdout ?? "";
}

function workingTreeFingerprint() {
  const hash = crypto.createHash("sha256");
  hash.update(git(["rev-parse", "HEAD"]));
  const changedFiles = git(["ls-files", "--modified", "--others", "--exclude-standard"]).split("\n").filter(Boolean).sort();

  for (const file of changedFiles) {
    hash.update(file);
    const absolutePath = path.join(projectDir, file);
    if (fs.statSync(absolutePath, { throwIfNoEntry: false })?.isFile()) hash.update(fs.readFileSync(absolutePath));
  }
  return hash.digest("hex");
}

function readLastPassingFingerprint() {
  return fs.existsSync(lastPassingFingerprintFile) ? fs.readFileSync(lastPassingFingerprintFile, "utf8") : "";
}

const input = await readHookInput();
const fingerprint = workingTreeFingerprint();

if (fingerprint === readLastPassingFingerprint()) process.exit(0);

const result = spawnSync("pnpm check", { cwd: projectDir, encoding: "utf8", shell: true });

if (result.status === 0) {
  fs.mkdirSync(path.dirname(lastPassingFingerprintFile), { recursive: true });
  fs.writeFileSync(lastPassingFingerprintFile, fingerprint);
  process.exit(0);
}

const output = `${result.stdout}${result.stderr}`.slice(-outputTailLength);

if (input.stop_hook_active) {
  process.stderr.write(`pnpm check is still failing after a fix attempt. Tell the user what is failing:\n${output}`);
  process.exit(0);
}

process.stderr.write(`pnpm check failed. Fix these problems before finishing:\n${output}`);
process.exit(2);
