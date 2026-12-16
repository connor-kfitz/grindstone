"use client";

import { useId, useRef, useState } from "react";

import type { KeyboardEvent } from "react";

import { useDrillRunner } from "@/hooks/use-drill-runner";
import { formatCall, insertIndent, resultSummary } from "@/lib/helpers";
import type { Drill } from "@/types/drill.types";
import type { DrillLanguageId } from "@/types/runner.types";

const languageLabels: Record<DrillLanguageId, string> = { python: "Python", typescript: "TypeScript" }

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
  const codeId = useId();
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

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex gap-4">
        <legend className="sr-only">Language</legend>
        {(Object.keys(languageLabels) as DrillLanguageId[]).map((option) => (
          <label key={option} className="flex items-center gap-2">
            <input type="radio" name="language" value={option} checked={language === option} onChange={() => setLanguage(option)}/>
            {languageLabels[option]}
          </label>
        ))}
      </fieldset>

      <div className="flex flex-col gap-1">
        <label htmlFor={codeId} className="text-sm font-medium">Code</label>
        <textarea
          id={codeId}
          aria-describedby={`${codeId}-hint`}
          className="min-h-64 rounded border border-neutral-300 p-3 font-mono text-sm"
          spellCheck={false}
          value={code[language]}
          onChange={(event) => setCode({ ...code, [language]: event.target.value })}
          onKeyDown={handleCodeKeyDown}
        />
        <p id={`${codeId}-hint`} className="text-xs text-neutral-600">Tab indents. Press Esc, then Tab, to leave the code box.</p>
      </div>

      <div className="flex gap-2">
        <button type="button" className="rounded bg-neutral-900 px-4 py-2 text-white disabled:opacity-50" disabled={busy} onClick={() => run(language, code[language])}>
          Run tests
        </button>
        <button type="button" className="rounded border border-neutral-300 px-4 py-2" onClick={() => setCode({ ...code, [language]: starterCode(drill)[language] })}>
          Reset code
        </button>
      </div>

      <section aria-labelledby="results-heading" className="flex flex-col gap-2">
        <h2 id="results-heading" className="text-lg font-semibold">Results</h2>
        <p role="status">
          {(state.status === "idle" || state.status === "loading" || state.status === "running") && statusMessages[state.status]}
          {state.status === "error" && state.message}
          {state.status === "done" && resultSummary(state.result)}
        </p>
        {state.status === "done" && (
          <ul className="flex flex-col gap-1 font-mono text-sm">
            {state.result.outcomes.map((outcome, index) => (
              <li key={index} className={outcome.passed ? "text-green-700" : "text-red-700"}>
                {outcome.passed ? "Pass" : "Fail"}: {formatCall(drill.languages[state.result.language].functionName, outcome.args)}
                {" "}expected {JSON.stringify(outcome.expected)}
                {outcome.error ? `, error: ${outcome.error}` : `, got ${JSON.stringify(outcome.actual ?? null)}`}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
