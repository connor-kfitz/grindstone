import { CheckIcon, CircleDashedIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { errorLocation, formatCall, formatValue, languageLabel, methodNameIn, outcomesByLevel, resultSummary, testsUpTo } from "@/lib/helpers";
import type { ProblemTestOutcome, StepOutcome } from "@/types/problem.types";
import type { ProblemResultsProps } from "@/types/ui.types";

const tone = {
  pass: "border-success/30 bg-success/5",
  fail: "border-destructive/30 bg-destructive/5",
  pending: "border-border bg-transparent"
}

const statusMessages = {
  idle: "Not run yet. Run the tests to check your code.",
  loading: "Loading Python… the first run takes a few seconds.",
  running: "Running tests…"
}

const rowWords = { pass: "Pass: ", fail: "Fail: ", pending: "Not run: ", "not-run": "Not run: " }

function StateIcon({ state }: { state: keyof typeof rowWords }) {
  if (state === "pass") return <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-success"/>;
  if (state === "fail") return <XIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive"/>;
  return <CircleDashedIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground"/>;
}

function errorText(error: NonNullable<StepOutcome["error"]>) {
  const location = errorLocation(error);
  return location ? `${location} · ${error.message}` : error.message;
}

export function ProblemResults({ problem, language, level, code, state, blocked, onFocusLine }: ProblemResultsProps) {
  const result = state.status === "done" ? state.result : null;
  const shownLanguage = result?.language ?? language;
  const stale = state.status === "done" && (state.result.language !== language || state.code !== code);
  const staleNote = result && result.language !== language ? `These results are for ${languageLabel(result.language)}.` : "Code changed since this run.";
  const outcomes: (ProblemTestOutcome & { state: keyof typeof tone })[] = result
    ? result.outcomes.map((outcome) => ({ ...outcome, state: result.loadError ? "pending" : outcome.passed ? "pass" : "fail" }))
    : testsUpTo(problem, level).map((test) => ({ level: test.level, label: test.label, passed: false, steps: [], state: "pending" }));
  const regression = Boolean(result && !result.loadError && result.outcomes.some((outcome) => outcome.level < result.level && !outcome.passed));

  const status = blocked
    ? `Fix the syntax error on line ${blocked.line} before running.`
    : state.status === "done" ? resultSummary(state.result)
      : state.status === "error" ? state.message : statusMessages[state.status];
  const statusTone = blocked || state.status === "error" || (result && !result.passed)
    ? "text-destructive"
    : result?.passed ? "text-success" : "text-muted-foreground";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p role="status" className={`text-sm font-medium ${statusTone}`}>{status}</p>
        {stale && <p className="text-xs text-muted-foreground">{staleNote}</p>}
      </div>

      {regression && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          A test from an earlier level fails: something you changed broke it.
        </p>
      )}

      {result?.loadError && (
        <div className="flex flex-col gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3">
          <p className="text-sm font-medium text-destructive">
            {result.loadError.line ? `Your code stopped on line ${result.loadError.line}${result.loadError.file ? ` of ${result.loadError.file}` : ""}` : "Your code didn't load"}
          </p>
          <pre className="font-mono text-xs leading-relaxed whitespace-pre-wrap text-foreground">{result.loadError.message}</pre>
          {result.loadError.line && (
            <Button size="sm" variant="outline" className="self-start" onClick={() => onFocusLine(result.loadError?.line ?? 1, result.loadError?.file)}>
              {result.loadError.file ? `Go to ${result.loadError.file}, line ${result.loadError.line}` : `Go to line ${result.loadError.line}`}
            </Button>
          )}
        </div>
      )}

      <div className={`flex flex-col gap-4 transition-opacity ${stale ? "opacity-60" : ""}`}>
        {outcomesByLevel(outcomes).map((group) => (
          <section key={group.level} aria-label={`Level ${group.level} tests`} className="flex flex-col gap-1.5">
            <h3 className="text-xs font-medium text-muted-foreground">
              {result && !result.loadError ? `Level ${group.level} · ${group.passed} of ${group.outcomes.length} passed` : `Level ${group.level}`}
            </h3>
            <ul aria-label="Tests" className="flex flex-col gap-1.5">
              {group.outcomes.map((outcome) => (
                <li key={outcome.label} className={`flex gap-2.5 rounded-md border px-3 py-2 ${tone[outcome.state]}`}>
                  <StateIcon state={outcome.state}/>
                  <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                    <p className="break-words">
                      <span className="sr-only">{rowWords[outcome.state]}</span>
                      {outcome.label}
                    </p>
                    {outcome.error && <p className="font-mono text-xs break-words text-destructive">{errorText(outcome.error)}</p>}
                    {outcome.state === "fail" && (
                      <ol aria-label="Steps" className="flex flex-col gap-1 font-mono text-xs">
                        {outcome.steps.map((step, index) => (
                          <li key={index} className={`flex gap-2 ${step.status === "not-run" ? "opacity-60" : ""}`}>
                            <StateIcon state={step.status}/>
                            <div className="flex min-w-0 flex-col">
                              <span className="break-words">
                                <span className="sr-only">{rowWords[step.status]}</span>
                                {formatCall(methodNameIn(step.call, shownLanguage), step.args, shownLanguage)}
                              </span>
                              <span className="break-words text-muted-foreground">
                                {"expected "}
                                <span className="text-foreground">{formatValue(step.expected, shownLanguage)}</span>
                                {step.status === "fail" && !step.error && (
                                  <>
                                    {", got "}
                                    <span className="text-destructive">{formatValue(step.actual ?? null, shownLanguage)}</span>
                                  </>
                                )}
                              </span>
                              {step.error && <span className="break-words text-destructive">{errorText(step.error)}</span>}
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                    {outcome.output && (
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs text-muted-foreground">Output</span>
                        <pre className="max-h-40 overflow-auto rounded border bg-background/60 px-2 py-1 font-mono text-xs whitespace-pre-wrap">{outcome.output}</pre>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
