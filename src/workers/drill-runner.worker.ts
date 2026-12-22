import type { PyodideAPI } from "pyodide";
import { runPythonDrill, runTypeScriptDrill } from "@/lib/drill-runner";
import { errorMessage } from "@/lib/helpers";
import { runPythonProblem, runTypeScriptProblem } from "@/lib/problem-runner";
import { loadPythonRuntime } from "@/lib/pyodide-loader";
import type { RunnerMessage, RunnerRequest, RunRequest, RunResult } from "@/types/runner.types";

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

async function run({ id, language, target, code }: RunRequest): Promise<RunResult> {
  if (language === "typescript") {
    post({ kind: "started", id });
    return target.kind === "drill" ? runTypeScriptDrill(target.drill, code) : runTypeScriptProblem(target.problem, target.level, target.files);
  }

  const runtime = await pythonRuntime();
  post({ kind: "started", id });
  return target.kind === "drill" ? runPythonDrill(runtime, target.drill, code) : runPythonProblem(runtime, target.problem, target.level, target.files);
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
