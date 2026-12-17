import fs from "node:fs";
import path from "node:path";

const sourceDir = path.join(process.cwd(), "node_modules", "monaco-editor", "min", "vs");
const targetDir = path.join(process.cwd(), "public", "monaco", "vs");

fs.rmSync(targetDir, { recursive: true, force: true });
fs.cpSync(sourceDir, targetDir, { recursive: true });
