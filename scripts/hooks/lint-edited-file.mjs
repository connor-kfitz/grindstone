import path from "node:path";

import { spawnSync } from "node:child_process";
import { projectDir, readHookInput } from "./read-hook-input.mjs";

const lintableExtensions = new Set([".js", ".mjs", ".ts", ".tsx", ".mts"]);

const input = await readHookInput();
const filePath = input.tool_input?.file_path;

if (!filePath || !lintableExtensions.has(path.extname(filePath))) process.exit(0);

const relativePath = path.relative(projectDir, filePath);
if (relativePath.startsWith("..") || relativePath.split(path.sep).includes("node_modules")) process.exit(0);

const eslintBin = path.join(projectDir, "node_modules", "eslint", "bin", "eslint.js");
const result = spawnSync(process.execPath, [eslintBin, "--fix", "--no-warn-ignored", filePath], {
  cwd: projectDir,
  encoding: "utf8"
});

if (result.status !== 0) {
  process.stderr.write(`ESLint found problems it could not auto-fix in ${relativePath}:\n${result.stdout}${result.stderr}`);
  process.exit(2);
}
