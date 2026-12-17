import type { ClassicWorkerScope, PyodideModule } from "@/types/pyodide.types";

const pyodideIndexUrl = "/pyodide/";
const importNatively = new Function("url", "return import(url)") as (url: string) => Promise<PyodideModule>;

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

export async function loadPythonRuntime() {
  const { loadPyodide } = await importPyodideAsModuleWorker();
  return loadPyodide({ indexURL: pyodideIndexUrl });
}
