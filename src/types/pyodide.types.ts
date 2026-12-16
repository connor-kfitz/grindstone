import type { loadPyodide } from "pyodide";

export interface PyodideModule {
  loadPyodide: typeof loadPyodide;
}

export interface ClassicWorkerScope {
  importScripts: (...urls: string[]) => void;
}
