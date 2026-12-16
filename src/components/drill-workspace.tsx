"use client";

import { useRef, useState } from "react";

import type { KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
import { SegmentedRadioGroup } from "@/components/ui/segmented-radio-group";
import { TextAreaField } from "@/components/ui/text-area-field";
import { useDrillRunner } from "@/hooks/use-drill-runner";
import { formatCall, insertIndent, resultSummary } from "@/lib/helpers";
import type { Drill } from "@/types/drill.types";
import type { DrillLanguageId } from "@/types/runner.types";
import type { RadioOption } from "@/types/ui.types";

const languageOptions: RadioOption<DrillLanguageId>[] = [
  { value: "python", label: "Python" },
  { value: "typescript", label: "TypeScript" }
];

const indents: Record<DrillLanguageId, string> = { python: "    ", typescript: "  " }

const statusMessages = { idle: "Run the tests to check your code.", loading: "Loading Python…", running: "Running tests…" }

function starterCode(drill: Drill): Record<DrillLanguageId, string> {
  return { python: drill.languages.python.starter, typescript: drill.languages.typescript.starter }
}

export function DrillWorkspace({ drill }: { drill: Drill }) {
  const [language, setLanguage] = useState<DrillLanguageId>("python");
  const [code, setCode] = useState(() => starterCode(drill));
  const { state, run } = useDrillRunner(drill);
  const busy = state.status === "loading" || state.status === "running";
  const escapedRef = useRef(false);

  function handleCodeKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    const escaped = escapedRef.current;
    escapedRef.current = event.key === "Escape";
    if (event.key !== "Tab" || event.shiftKey || escaped) return;

    event.preventDefault();
    const textarea = event.currentTarget;
    const { text, cursor } = insertIndent(textarea.value, textarea.selectionStart, textarea.selectionEnd, indents[language]);
    setCode({ ...code, [language]: text });
    requestAnimationFrame(() => textarea.setSelectionRange(cursor, cursor));
  }

  const statusTone = state.status === "done"
    ? state.result.passed ? "text-pass" : "text-fail"
    : state.status === "error" ? "text-fail" : "text-muted";

  return (
    <div className="flex flex-col gap-5">
      <SegmentedRadioGroup label="Language" options={languageOptions} value={language} onChange={setLanguage}/>

      <TextAreaField
        label="Code"
        description="Tab indents. Press Esc, then Tab, to leave the code box."
        monospace
        value={code[language]}
        onChange={(value) => setCode({ ...code, [language]: value })}
        textAreaProps={{ spellCheck: false, onKeyDown: handleCodeKeyDown }}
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
