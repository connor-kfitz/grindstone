import type { PyodideAPI } from "pyodide";
import { loadPythonRuntime } from "@/lib/pyodide-loader";
import { checkPythonSyntax } from "@/lib/python-syntax";
import type { SyntaxCheckRequest, SyntaxCheckResponse } from "@/types/runner.types";

let pyodide: Promise<PyodideAPI> | null = null;

self.addEventListener("message", (event: MessageEvent<SyntaxCheckRequest>) => {
  const { id, code } = event.data;
  pyodide ??= loadPythonRuntime();
  pyodide.then(
    (runtime) => self.postMessage({ id, issue: checkPythonSyntax(runtime, code) } satisfies SyntaxCheckResponse),
    () => self.postMessage({ id, issue: null } satisfies SyntaxCheckResponse)
  );
});
