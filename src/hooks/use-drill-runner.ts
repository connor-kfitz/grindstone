import { useCallback, useEffect, useRef, useState } from "react";

import type { Drill } from "@/types/drill.types";
import type { DrillLanguageId, RunnerMessage, RunRequest, RunState } from "@/types/runner.types";

export const runTimeoutMs = 5000;

function createWorker() {
  return new Worker(new URL("../workers/drill-runner.worker.ts", import.meta.url), { type: "module" });
}

export function useDrillRunner(drill: Drill) {
  const workerRef = useRef<Worker | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRunRef = useRef<{ id: number; language: DrillLanguageId } | null>(null);
  const runCountRef = useRef(0);
  const pythonReadyRef = useRef(false);
  const [state, setState] = useState<RunState>({ status: "idle" });

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  const stopWorker = useCallback(() => {
    clearTimer();
    workerRef.current?.terminate();
    workerRef.current = null;
    activeRunRef.current = null;
    pythonReadyRef.current = false;
  }, [clearTimer]);

  useEffect(() => stopWorker, [stopWorker]);

  const fail = useCallback((message: string) => {
    stopWorker();
    setState({ status: "error", message });
  }, [stopWorker]);

  const handleMessage = useCallback((event: MessageEvent<RunnerMessage>) => {
    const message = event.data;
    const activeRun = activeRunRef.current;
    if (!activeRun || message.id !== activeRun.id) return;

    if (message.kind === "started") {
      if (activeRun.language === "python") pythonReadyRef.current = true;
      setState({ status: "running" });
      timerRef.current = setTimeout(() => fail(`Stopped after ${runTimeoutMs / 1000} seconds. Check for an infinite loop.`), runTimeoutMs);
      return;
    }

    clearTimer();
    activeRunRef.current = null;
    setState(message.kind === "finished" ? { status: "done", result: message.result } : { status: "error", message: message.error });
  }, [clearTimer, fail]);

  const ensureWorker = useCallback(() => {
    if (workerRef.current) return workerRef.current;
    const worker = createWorker();
    worker.addEventListener("message", handleMessage);
    worker.addEventListener("error", (event) => fail(event.message || "The code runner crashed."));
    workerRef.current = worker;
    return worker;
  }, [fail, handleMessage]);

  const run = useCallback((language: DrillLanguageId, code: string) => {
    if (activeRunRef.current) stopWorker();
    const id = runCountRef.current + 1;
    runCountRef.current = id;

    const worker = ensureWorker();
    activeRunRef.current = { id, language }
    setState({ status: language === "python" && !pythonReadyRef.current ? "loading" : "running" });
    worker.postMessage({ id, language, drill, code } satisfies RunRequest);
  }, [drill, ensureWorker, stopWorker]);

  return { state, run }
}
