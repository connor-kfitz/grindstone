import { CheckIcon, CircleDashedIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatCall, formatValue, resultSummary } from "@/lib/helpers";
import type { DrillResultsProps } from "@/types/ui.types";

const rowTone = {
  pass: "border-success/30 bg-success/5",
  fail: "border-destructive/30 bg-destructive/5",
  pending: "border-border bg-transparent"
}

const statusMessages = {
  idle: "Not run yet. Run the tests to check your code.",
  loading: "Loading Python… the first run takes a few seconds.",
  running: "Running tests…"
}

function RowIcon({ state }: { state: keyof typeof rowTone }) {
  if (state === "pass") return <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-success"/>;
  if (state === "fail") return <XIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive"/>;
  return <CircleDashedIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground"/>;
}

export function DrillResults({ drill, language, code, state, blocked, onFocusLine }: DrillResultsProps) {
  const result = state.status === "done" ? state.result : null;
  const shownLanguage = result?.language ?? language;
  const functionName = drill.languages[shownLanguage].functionName;
  const stale = state.status === "done" && (state.result.language !== language || state.code !== code);
  const staleNote = result && result.language !== language ? `These results are for ${result.language === "python" ? "Python" : "TypeScript"}.` : "Code changed since this run.";

  const status = blocked
    ? `Fix the syntax error on line ${blocked.line} before running.`
    : state.status === "done" ? resultSummary(state.result)
      : state.status === "error" ? state.message : statusMessages[state.status];
  const tone = blocked || state.status === "error" || (result && !result.passed)
    ? "text-destructive"
    : result?.passed ? "text-success" : "text-muted-foreground";

  const rows = result
    ? result.outcomes.map((outcome) => ({ ...outcome, state: result.loadError ? "pending" as const : outcome.passed ? "pass" as const : "fail" as const }))
    : drill.tests.map((test) => ({ ...test, state: "pending" as const, actual: undefined, error: undefined, output: undefined }));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p role="status" className={`text-sm font-medium ${tone}`}>{status}</p>
        {stale && <p className="text-xs text-muted-foreground">{staleNote}</p>}
      </div>

      {result?.loadError && (
        <div className="flex flex-col gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3">
          <p className="text-sm font-medium text-destructive">
            {result.loadError.line ? `Your code stopped on line ${result.loadError.line}` : "Your code didn't load"}
          </p>
          <pre className="font-mono text-xs leading-relaxed whitespace-pre-wrap text-foreground">{result.loadError.message}</pre>
          {result.loadError.line && (
            <Button size="sm" variant="outline" className="self-start" onClick={() => onFocusLine(result.loadError?.line ?? 1)}>
              {`Go to line ${result.loadError.line}`}
            </Button>
          )}
        </div>
      )}

      <ul aria-label="Tests" className={`flex flex-col gap-1.5 transition-opacity ${stale ? "opacity-60" : ""}`}>
        {rows.map((row, index) => (
          <li key={index} className={`flex gap-2.5 rounded-md border px-3 py-2 ${rowTone[row.state]}`}>
            <RowIcon state={row.state}/>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5 font-mono text-sm">
              <p className="break-words">
                <span className="sr-only">{row.state === "pass" ? "Pass: " : row.state === "fail" ? "Fail: " : "Not run: "}</span>
                {row.label ?? formatCall(functionName, row.args, shownLanguage)}
              </p>
              <p className="text-xs break-words text-muted-foreground">
                {"expected "}
                <span className="text-foreground">{formatValue(row.expected, shownLanguage)}</span>
                {row.state === "fail" && !row.error && (
                  <>
                    {", got "}
                    <span className="text-destructive">{formatValue(row.actual ?? null, shownLanguage)}</span>
                  </>
                )}
              </p>
              {row.error && (
                <p className="text-xs break-words text-destructive">
                  {row.error.line ? `Line ${row.error.line} · ${row.error.message}` : row.error.message}
                </p>
              )}
              {row.output && (
                <div className="mt-1 flex flex-col gap-0.5">
                  <span className="text-xs text-muted-foreground">Output</span>
                  <pre className="max-h-40 overflow-auto rounded border bg-background/60 px-2 py-1 text-xs whitespace-pre-wrap">{row.output}</pre>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
