"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { CodeEditor } from "@/components/ui/code-editor";
import { SegmentedRadioGroup } from "@/components/ui/segmented-radio-group";
import { useDrillRunner } from "@/hooks/use-drill-runner";
import { usePythonSyntaxCheck } from "@/hooks/use-python-syntax-check";
import { formatCall, resultSummary } from "@/lib/helpers";
import type { Drill } from "@/types/drill.types";
import type { DrillLanguageId } from "@/types/runner.types";
import type { RadioOption } from "@/types/ui.types";

const languageOptions: RadioOption<DrillLanguageId>[] = [
  { value: "python", label: "Python" },
  { value: "typescript", label: "TypeScript" }
];

const fileExtensions: Record<DrillLanguageId, string> = { python: "py", typescript: "ts" }

const statusMessages = { idle: "Run the tests to check your code.", loading: "Loading Python…", running: "Running tests…" }

function starterCode(drill: Drill): Record<DrillLanguageId, string> {
  return { python: drill.languages.python.starter, typescript: drill.languages.typescript.starter }
}

export function DrillWorkspace({ drill }: { drill: Drill }) {
  const [language, setLanguage] = useState<DrillLanguageId>("python");
  const [code, setCode] = useState(() => starterCode(drill));
  const { state, run } = useDrillRunner(drill);
  const syntaxIssue = usePythonSyntaxCheck(code[language], language === "python");
  const issues = useMemo(() => (syntaxIssue ? [syntaxIssue] : []), [syntaxIssue]);
  const busy = state.status === "loading" || state.status === "running";

  const statusTone = state.status === "done"
    ? state.result.passed ? "text-pass" : "text-fail"
    : state.status === "error" ? "text-fail" : "text-muted";

  return (
    <div className="flex flex-col gap-5">
      <SegmentedRadioGroup label="Language" options={languageOptions} value={language} onChange={setLanguage}/>

      <CodeEditor
        label="Code"
        description="Tab indents. Press Esc, then Tab, to leave the editor."
        language={language}
        path={`${drill.id}.${fileExtensions[language]}`}
        value={code[language]}
        onChange={(value) => setCode({ ...code, [language]: value })}
        issues={issues}
      />

      <div className="flex gap-2">
        <Button variant="primary" isDisabled={busy} onPress={() => run(language, code[language])}>
          Run tests
        </Button>
        <Button onPress={() => setCode({ ...code, [language]: starterCode(drill)[language] })}>
          Reset code
        </Button>
      </div>

      <section aria-labelledby="results-heading" className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
        <h2 id="results-heading" className="text-xs font-medium uppercase tracking-wider text-muted">Results</h2>
        <p role="status" className={`font-mono text-sm ${statusTone}`}>
          {(state.status === "idle" || state.status === "loading" || state.status === "running") && statusMessages[state.status]}
          {state.status === "error" && state.message}
          {state.status === "done" && resultSummary(state.result)}
        </p>
        {state.status === "done" && (
          <ul className="flex flex-col gap-1 font-mono text-sm">
            {state.result.outcomes.map((outcome, index) => (
              <li
                key={index}
                className={`border-l-2 py-1 pl-3 ${outcome.passed ? "border-pass text-foreground" : "border-fail bg-fail/5 text-foreground"}`}
              >
                <span className={outcome.passed ? "text-pass" : "text-fail"}>{outcome.passed ? "Pass" : "Fail"}</span>
                : {formatCall(drill.languages[state.result.language].functionName, outcome.args)}
                <span className="text-muted">
                  {" "}expected {JSON.stringify(outcome.expected)}
                  {outcome.error ? `, error: ${outcome.error}` : `, got ${JSON.stringify(outcome.actual ?? null)}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
