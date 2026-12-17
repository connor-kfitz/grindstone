"use client";

import Link from "next/link";

import { useSearchParams } from "next/navigation";

import { useEffect, useMemo, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CodeEditor } from "@/components/ui/code-editor";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useDrillRunner } from "@/hooks/use-drill-runner";
import { usePythonSyntaxCheck } from "@/hooks/use-python-syntax-check";
import { formatCall, resultSummary } from "@/lib/helpers";
import { recordRun } from "@/lib/progress";
import type { Drill, DrillSummary } from "@/types/drill.types";
import type { DrillLanguageId } from "@/types/runner.types";

const languages: { value: DrillLanguageId; label: string }[] = [
  { value: "python", label: "Python" },
  { value: "typescript", label: "TypeScript" }
];

const fileExtensions: Record<DrillLanguageId, string> = { python: "py", typescript: "ts" }

const statusMessages = { idle: "Run the tests to check your code.", loading: "Loading Python…", running: "Running tests…" }

function starterCode(drill: Drill): Record<DrillLanguageId, string> {
  return { python: drill.languages.python.starter, typescript: drill.languages.typescript.starter }
}

export function DrillWorkspace({ drill, next }: { drill: Drill; next: DrillSummary | null }) {
  const searchParams = useSearchParams();
  const [language, setLanguage] = useState<DrillLanguageId>(() => (searchParams.get("lang") === "typescript" ? "typescript" : "python"));
  const [code, setCode] = useState(() => starterCode(drill));
  const { state, run } = useDrillRunner(drill);
  const syntaxIssue = usePythonSyntaxCheck(code[language], language === "python");
  const issues = useMemo(() => (syntaxIssue ? [syntaxIssue] : []), [syntaxIssue]);
  const busy = state.status === "loading" || state.status === "running";

  useEffect(() => {
    if (state.status !== "done") return;
    recordRun({ drillId: drill.id, language: state.result.language, passed: state.result.passed, at: new Date() });
  }, [drill.id, state]);

  const statusTone = state.status === "done"
    ? state.result.passed ? "text-success" : "text-destructive"
    : state.status === "error" ? "text-destructive" : "text-muted-foreground";

  return (
    <div className="flex flex-col gap-5">
      <ToggleGroup
        aria-label="Language"
        variant="outline"
        spacing={0}
        value={[language]}
        onValueChange={(value) => {
          const next = languages.find((option) => option.value === value[0]);
          if (next) setLanguage(next.value);
        }}
      >
        {languages.map((option) => (
          <ToggleGroupItem key={option.value} value={option.value}>{option.label}</ToggleGroupItem>
        ))}
      </ToggleGroup>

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
        <Button disabled={busy} onClick={() => run(language, code[language])}>
          Run tests
        </Button>
        <Button variant="outline" onClick={() => setCode({ ...code, [language]: starterCode(drill)[language] })}>
          Reset code
        </Button>
      </div>

      <section aria-labelledby="results-heading">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2 id="results-heading">Results</h2>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p role="status" className={`text-sm font-medium ${statusTone}`}>
              {(state.status === "idle" || state.status === "loading" || state.status === "running") && statusMessages[state.status]}
              {state.status === "error" && state.message}
              {state.status === "done" && resultSummary(state.result)}
            </p>
            {state.status === "done" && (
              <ul className="flex flex-col gap-1 font-mono text-sm">
                {state.result.outcomes.map((outcome, index) => (
                  <li
                    key={index}
                    className={`rounded-md border-l-2 px-3 py-1.5 ${outcome.passed ? "border-success bg-success/5" : "border-destructive bg-destructive/5"}`}
                  >
                    <span className={outcome.passed ? "text-success" : "text-destructive"}>{outcome.passed ? "Pass" : "Fail"}</span>
                    : {outcome.label ?? formatCall(drill.languages[state.result.language].functionName, outcome.args)}
                    <span className="text-muted-foreground">
                      {" "}expected {JSON.stringify(outcome.expected)}
                      {outcome.error ? `, error: ${outcome.error}` : `, got ${JSON.stringify(outcome.actual ?? null)}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {state.status === "done" && state.result.passed && next && (
              <Link href={`/drills/${next.id}`} className={buttonVariants({ className: "self-start" })}>
                {`Next step: ${next.title}`}
                <span aria-hidden> →</span>
              </Link>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
