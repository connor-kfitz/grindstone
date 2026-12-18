import { useEffect, useRef, useState } from "react";

import type { CodeIssue, SyntaxCheckRequest, SyntaxCheckResponse } from "@/types/runner.types";

export const syntaxCheckDelayMs = 400;

export function usePythonSyntaxCheck(code: string, enabled: boolean): { issue: CodeIssue | null; checked: boolean } {
  const workerRef = useRef<Worker | null>(null);
  const latestRequestRef = useRef(0);
  const latestCodeRef = useRef("");
  const [result, setResult] = useState<{ code: string; issue: CodeIssue | null }>({ code: "", issue: null });

  useEffect(() => () => {
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const timer = setTimeout(() => {
      if (!workerRef.current) {
        const worker = new Worker(new URL("../workers/python-syntax.worker.ts", import.meta.url), { type: "module" });
        worker.addEventListener("message", (event: MessageEvent<SyntaxCheckResponse>) => {
          if (event.data.id === latestRequestRef.current) setResult({ code: latestCodeRef.current, issue: event.data.issue });
        });
        workerRef.current = worker;
      }
      latestRequestRef.current += 1;
      latestCodeRef.current = code;
      workerRef.current.postMessage({ id: latestRequestRef.current, code } satisfies SyntaxCheckRequest);
    }, syntaxCheckDelayMs);
    return () => clearTimeout(timer);
  }, [code, enabled]);

  if (!enabled) return { issue: null, checked: true }
  return { issue: result.issue, checked: result.code === code }
}
