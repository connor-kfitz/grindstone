"use client";

import { CheckIcon, Loader2Icon } from "lucide-react";

import { useSearchParams } from "next/navigation";

import { useEffect, useMemo, useRef, useState } from "react";

import { LanguageSelect } from "@/components/language-select";
import { ProblemLevels } from "@/components/problem-levels";
import { ProblemResults } from "@/components/problem-results";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CodeEditor } from "@/components/ui/code-editor";
import { useDraft } from "@/hooks/use-draft";
import { usePythonStatus, useRunner } from "@/hooks/use-drill-runner";
import { useModifierKey } from "@/hooks/use-modifier-key";
import { useProgress } from "@/hooks/use-progress";
import { usePythonSyntaxCheck } from "@/hooks/use-python-syntax-check";
import { everyLanguagePhrase, firstUnsolvedLanguage, isSyntaxError, languageInfo, languageLabel, parseLanguage, problemLevelState, problemStatus } from "@/lib/helpers";
import { recordProblemRun } from "@/lib/progress";
import { warmPython } from "@/lib/runner-worker";
import type { Problem, ProblemRunResult } from "@/types/problem.types";
import type { CodeEditorHandle, DrillLanguageId } from "@/types/runner.types";

const pythonStatusLabels = { cold: "Python starts on first run", loading: "Loading Python…", ready: "Python ready" }

function showLevel(level: number) {
  const target = document.getElementById(`level-${level}`);
  target?.scrollIntoView({ behavior: "smooth", block: "start" });
  target?.focus({ preventScroll: true });
}

export function ProblemWorkspace({ problem }: { problem: Problem }) {
  const searchParams = useSearchParams();
  const [language, setLanguage] = useState<DrillLanguageId>(() => parseLanguage(searchParams.get("lang")) ?? "python");
  const starter = problem.languages[language].starter;
  const [code, setCode] = useDraft(`problem:${problem.id}`, language, starter);
  const [undo, setUndo] = useState<{ language: DrillLanguageId; code: string } | null>(null);
  const [blockedCode, setBlockedCode] = useState<string | null>(null);
  const editorRef = useRef<CodeEditorHandle>(null);
  const countedRef = useRef<string | null>(null);
  const { state, run } = useRunner<ProblemRunResult>();
  const pythonStatus = usePythonStatus();
  const modifierKey = useModifierKey();
  const progress = useProgress();
  const levels = problemLevelState(progress, problem, language);
  const nextLanguage = firstUnsolvedLanguage(problemStatus(progress, problem), language);
  const passedHere = state.status === "done" && state.result.passed && state.result.language === language ? state.result : null;
  const nextLevel = passedHere && passedHere.level < levels.total ? problem.levels[passedHere.level] : undefined;
  const syntaxCheck = usePythonSyntaxCheck(code, language === "python");
  const syntaxIssue = syntaxCheck.issue;
  const issues = useMemo(() => (syntaxIssue ? [syntaxIssue] : []), [syntaxIssue]);
  const busy = state.status === "loading" || state.status === "running";
  const blocked = blockedCode === code ? syntaxIssue : null;
  const canUndo = undo?.language === language && code === starter;

  useEffect(() => {
    if (language !== "python") return;
    const timer = setTimeout(warmPython, 250);
    return () => clearTimeout(timer);
  }, [language]);

  useEffect(() => {
    if (state.status !== "done" || isSyntaxError(state.result.loadError)) return;
    const { result } = state;
    const fingerprint = `${result.language}\n${result.level}\n${state.code}`;
    const counted = state.code.trim() !== problem.languages[result.language].starter.trim() && countedRef.current !== fingerprint;
    if (counted) countedRef.current = fingerprint;
    recordProblemRun({ problemId: problem.id, language: result.language, level: result.level, passed: result.passed, counted, at: new Date() });
  }, [problem, state]);

  const runTests = () => {
    if (syntaxIssue && syntaxCheck.checked) {
      setBlockedCode(code);
      editorRef.current?.focusLine(syntaxIssue.line);
      return;
    }
    setBlockedCode(null);
    run(language, code, { kind: "problem", problem, level: levels.current });
  }

  const resetCode = () => {
    if (code === starter) return;
    setUndo({ language, code });
    setCode(starter);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10">
      <div className="lg:sticky lg:top-8 lg:max-h-[calc(100vh-4rem)] lg:self-start lg:overflow-y-auto">
        <ProblemLevels problem={problem} language={language} levels={levels}/>
      </div>

      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <LanguageSelect value={language} onChange={setLanguage}/>
          {language === "python" && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {pythonStatus === "ready"
                ? <span aria-hidden className="size-1.5 rounded-full bg-success"/>
                : <Loader2Icon aria-hidden className={`size-3 ${pythonStatus === "loading" ? "animate-spin motion-reduce:animate-none" : ""}`}/>}
              {pythonStatusLabels[pythonStatus]}
            </p>
          )}
        </div>

        <CodeEditor
          ref={editorRef}
          label="Code"
          description="Tab indents. Press Esc, then Tab, to leave the editor."
          language={language}
          path={`${problem.id}.${languageInfo[language].fileExtension}`}
          value={code}
          onChange={(value) => {
            setCode(value);
            if (undo && value !== starter) setUndo(null);
          }}
          issues={issues}
          onRun={() => {
            if (!busy) runTests();
          }}
        />

        <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center gap-2 border-t bg-background/95 px-4 py-3 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0">
          <Button disabled={busy} onClick={runTests} aria-keyshortcuts="Control+Enter Meta+Enter">
            {busy && <Loader2Icon aria-hidden className="animate-spin motion-reduce:animate-none"/>}
            Run tests
            <kbd aria-hidden className="ml-1 hidden rounded border border-primary-foreground/25 px-1 font-sans text-[0.7rem] opacity-80 sm:inline">{`${modifierKey} ↵`}</kbd>
          </Button>
          {canUndo
            ? (
              <Button variant="outline" onClick={() => {
                setCode(undo.code);
                setUndo(null);
              }}>
                Undo reset
              </Button>
            )
            : <Button variant="ghost" disabled={code === starter} onClick={resetCode}>Reset code</Button>}
          <p aria-live="polite" className="text-xs text-muted-foreground">
            {canUndo ? "Code reset to the starter." : code !== starter ? "Draft saved in this browser." : ""}
          </p>
        </div>

        <section aria-labelledby="results-heading">
          <Card className={`transition-shadow duration-500 ${passedHere ? "ring-success/40" : ""}`}>
            <CardHeader>
              <CardTitle>
                <h2 id="results-heading">Results</h2>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <ProblemResults
                problem={problem}
                language={language}
                level={levels.current}
                code={code}
                state={state}
                blocked={blocked}
                onFocusLine={(line) => editorRef.current?.focusLine(line)}
              />
              {passedHere && (
                <div className="flex flex-col gap-3 rounded-lg border border-success/30 bg-success/8 p-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-success/15 text-success">
                      <CheckIcon aria-hidden className="size-5 animate-in zoom-in-50 duration-300 motion-reduce:animate-none"/>
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <p className="font-medium">
                        {nextLevel ? `Level ${passedHere.level} passed in ${languageLabel(language)}` : `Solved in ${languageLabel(language)}: all ${levels.total} levels`}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {nextLevel
                          ? `Level ${passedHere.level + 1} is unlocked: ${nextLevel.title}. Its tests run with every earlier level's.`
                          : nextLanguage ? `Build it again in ${languageLabel(nextLanguage)} next.` : `Solved in ${everyLanguagePhrase}. This problem is done.`}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {nextLevel && <Button onClick={() => showLevel(passedHere.level + 1)}>{`Go to level ${passedHere.level + 1}`}</Button>}
                    {!nextLevel && nextLanguage && <Button onClick={() => setLanguage(nextLanguage)}>{`Now solve it in ${languageLabel(nextLanguage)}`}</Button>}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}
