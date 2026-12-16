import type { PyodideAPI } from "pyodide";
import { runPythonDrill, runTypeScriptDrill } from "@/lib/drill-runner";
import { errorMessage } from "@/lib/helpers";
import type { ClassicWorkerScope, PyodideModule } from "@/types/pyodide.types";
import type { DrillRunResult, RunnerMessage, RunRequest } from "@/types/runner.types";

const pyodideIndexUrl = "/pyodide/";
const importNatively = new Function("url", "return import(url)") as (url: string) => Promise<PyodideModule>;

let pyodide: Promise<PyodideAPI> | null = null;

async function importPyodideAsModuleWorker() {
  const scope = self as unknown as ClassicWorkerScope;
  const { importScripts } = scope;
  scope.importScripts = () => {
    throw new TypeError("importScripts is unavailable in module workers");
  }
  try {
    return await importNatively(`${pyodideIndexUrl}pyodide.mjs`);
  } finally {
    scope.importScripts = importScripts;
  }
}

async function loadPythonRuntime() {
  const { loadPyodide } = await importPyodideAsModuleWorker();
  return loadPyodide({ indexURL: pyodideIndexUrl });
}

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
