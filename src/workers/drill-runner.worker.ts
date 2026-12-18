import type { PyodideAPI } from "pyodide";
import { runPythonDrill, runTypeScriptDrill } from "@/lib/drill-runner";
import { errorMessage } from "@/lib/helpers";
import { loadPythonRuntime } from "@/lib/pyodide-loader";
import type { DrillRunResult, RunnerMessage, RunnerRequest, RunRequest } from "@/types/runner.types";

let pyodide: Promise<PyodideAPI> | null = null;

function post(message: RunnerMessage) {
  self.postMessage(message);
}

async function pythonRuntime() {
  pyodide ??= loadPythonRuntime();
  try {
    const runtime = await pyodide;
    post({ kind: "ready" });
    return runtime;
  } catch (error) {
    pyodide = null;
    post({ kind: "unavailable" });
    throw error;
  }
}

async function run({ id, language, drill, code }: RunRequest): Promise<DrillRunResult> {
  if (language === "typescript") {
    post({ kind: "started", id });
    return runTypeScriptDrill(drill, code);
  }

  const runtime = await pythonRuntime();
  post({ kind: "started", id });
  return runPythonDrill(runtime, drill, code);
}

self.addEventListener("message", (event: MessageEvent<RunnerRequest>) => {
  const request = event.data;
  if (request.kind === "warm") {
    pythonRuntime().catch(() => undefined);
    return;
  }
  run(request).then(
    (result) => post({ kind: "finished", id: request.id, result }),
    (error: unknown) => post({ kind: "failed", id: request.id, error: errorMessage(error) })
  );
});
