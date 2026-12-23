import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { onRunnerCrash, onRunnerMessage, postToRunner, readPythonStatus, resetRunner, subscribeToPythonStatus, takeRunId } from "@/lib/runner-worker";
import type { Drill } from "@/types/drill.types";
import type { DrillLanguageId, DrillRunResult, PythonRuntimeStatus, RunResult, RunState, RunTarget } from "@/types/runner.types";

export const runTimeoutMs = 5000;

function coldOnServer(): PythonRuntimeStatus {
  return "cold";
}

const notRunYet: RunState = { status: "idle" }

export function usePythonStatus() {
  return useSyncExternalStore(subscribeToPythonStatus, readPythonStatus, coldOnServer);
}

export function useRunner<Result extends RunResult>() {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRunRef = useRef<{ id: number; language: DrillLanguageId; code: string } | null>(null);
  const [state, setState] = useState<RunState<Result>>({ status: "idle" });

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  const finish = useCallback((next: RunState<Result>) => {
    clearTimer();
    activeRunRef.current = null;
    setState(next);
  }, [clearTimer]);

  useEffect(() => {
    const stopListening = onRunnerMessage((message) => {
      const activeRun = activeRunRef.current;
      if (!activeRun || !("id" in message) || message.id !== activeRun.id) return;

      if (message.kind === "started") {
        setState({ status: "running" });
        timerRef.current = setTimeout(() => {
          resetRunner();
          finish({ status: "error", message: `Stopped after ${runTimeoutMs / 1000} seconds. Check for an infinite loop.` });
        }, runTimeoutMs);
        return;
      }

      finish(message.kind === "finished"
        ? { status: "done", result: message.result as Result, code: activeRun.code }
        : { status: "error", message: message.error });
    });
    const stopCrashListener = onRunnerCrash((message) => {
      if (activeRunRef.current) finish({ status: "error", message });
    });

    return () => {
      stopListening();
      stopCrashListener();
      clearTimer();
      if (activeRunRef.current) resetRunner();
      activeRunRef.current = null;
    }
  }, [clearTimer, finish]);

  const run = useCallback((language: DrillLanguageId, code: string, target: RunTarget) => {
    if (activeRunRef.current) resetRunner();
    clearTimer();
    const id = takeRunId();
    activeRunRef.current = { id, language, code }
    setState({ status: language === "python" && readPythonStatus() !== "ready" ? "loading" : "running" });
    postToRunner({ kind: "run", id, language, target, code });
  }, [clearTimer]);

  return { state, run }
}

export function useDrillRunner(drill: Drill) {
  const { state, run } = useRunner<DrillRunResult>();
  const [ranVariation, setRanVariation] = useState(drill.variation);
  const runDrill = useCallback((language: DrillLanguageId, code: string) => {
    setRanVariation(drill.variation);
    run(language, code, { kind: "drill", drill });
  }, [drill, run]);
  return { state: ranVariation === drill.variation ? state : notRunYet, run: runDrill }
}
