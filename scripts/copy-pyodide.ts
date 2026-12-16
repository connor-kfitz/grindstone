import fs from "node:fs";
import path from "node:path";

const sourceDir = path.join(process.cwd(), "node_modules", "pyodide");
const targetDir = path.join(process.cwd(), "public", "pyodide");
const runtimeFiles = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];

fs.mkdirSync(targetDir, { recursive: true });
for (const file of runtimeFiles) {
  fs.copyFileSync(path.join(sourceDir, file), path.join(targetDir, file));
}
