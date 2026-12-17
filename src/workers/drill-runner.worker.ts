import type { PyodideAPI } from "pyodide";
import { runPythonDrill, runTypeScriptDrill } from "@/lib/drill-runner";
import { errorMessage } from "@/lib/helpers";
import { loadPythonRuntime } from "@/lib/pyodide-loader";
import type { DrillRunResult, RunnerMessage, RunRequest } from "@/types/runner.types";

let pyodide: Promise<PyodideAPI> | null = null;

function post(message: RunnerMessage) {
  self.postMessage(message);
}

async function run({ id, language, drill, code }: RunRequest): Promise<DrillRunResult> {
  if (language === "typescript") {
    post({ kind: "started", id });
    return runTypeScriptDrill(drill, code);
  }

  pyodide ??= loadPythonRuntime();
  const runtime = await pyodide;
  post({ kind: "started", id });
  return runPythonDrill(runtime, drill, code);
}

self.addEventListener("message", (event: MessageEvent<RunRequest>) => {
  const { id } = event.data;
  run(event.data).then(
    (result) => post({ kind: "finished", id, result }),
    (error: unknown) => post({ kind: "failed", id, error: errorMessage(error) })
  );
});
