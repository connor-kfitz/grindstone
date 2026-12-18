import type { PythonRuntimeStatus, RunnerMessage, RunnerRequest } from "@/types/runner.types";

let worker: Worker | null = null;
let pythonStatus: PythonRuntimeStatus = "cold";
let nextRunId = 0;

const messageListeners = new Set<(message: RunnerMessage) => void>();
const crashListeners = new Set<(message: string) => void>();
const statusListeners = new Set<() => void>();

function setPythonStatus(next: PythonRuntimeStatus) {
  if (next === pythonStatus) return;
  pythonStatus = next;
  statusListeners.forEach((listener) => listener());
}

function ensureWorker() {
  if (worker) return worker;
  const created = new Worker(new URL("../workers/drill-runner.worker.ts", import.meta.url), { type: "module" });
  created.addEventListener("message", (event: MessageEvent<RunnerMessage>) => {
    if (event.data.kind === "ready") setPythonStatus("ready");
    if (event.data.kind === "unavailable") setPythonStatus("cold");
    messageListeners.forEach((listener) => listener(event.data));
  });
  created.addEventListener("error", (event) => {
    const message = event.message || "The code runner crashed.";
    resetRunner();
    crashListeners.forEach((listener) => listener(message));
  });
  worker = created;
  return created;
}

export function postToRunner(request: RunnerRequest) {
  const needsPython = request.kind === "warm" || request.language === "python";
  if (needsPython && pythonStatus === "cold") setPythonStatus("loading");
  ensureWorker().postMessage(request);
}

export function warmPython() {
  if (pythonStatus === "cold") postToRunner({ kind: "warm" });
}

export function resetRunner() {
  worker?.terminate();
  worker = null;
  setPythonStatus("cold");
}

export function takeRunId() {
  nextRunId += 1;
  return nextRunId;
}

export function onRunnerMessage(listener: (message: RunnerMessage) => void) {
  messageListeners.add(listener);
  return () => {
    messageListeners.delete(listener);
  }
}

export function onRunnerCrash(listener: (message: string) => void) {
  crashListeners.add(listener);
  return () => {
    crashListeners.delete(listener);
  }
}

export function subscribeToPythonStatus(listener: () => void) {
  statusListeners.add(listener);
  return () => {
    statusListeners.delete(listener);
  }
}

export function readPythonStatus() {
  return pythonStatus;
}
