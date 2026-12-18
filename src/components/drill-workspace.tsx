"use client";

import Link from "next/link";

import { CheckIcon, Loader2Icon } from "lucide-react";

import { useSearchParams } from "next/navigation";

import { useEffect, useMemo, useRef, useState } from "react";

import type { CSSProperties } from "react";

import { DrillResults } from "@/components/drill-results";
import { DrillStatusMarks } from "@/components/home/drill-status-marks";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CodeEditor } from "@/components/ui/code-editor";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useDraft } from "@/hooks/use-draft";
import { useDrillRunner, usePythonStatus } from "@/hooks/use-drill-runner";
import { useModifierKey } from "@/hooks/use-modifier-key";
import { useProgress } from "@/hooks/use-progress";
import { usePythonSyntaxCheck } from "@/hooks/use-python-syntax-check";
import { drillStatus, isSyntaxError, languageLabels } from "@/lib/helpers";
import { recordRun } from "@/lib/progress";
import { warmPython } from "@/lib/runner-worker";
import type { Drill, DrillSummary } from "@/types/drill.types";
import type { CodeEditorHandle, DrillLanguageId } from "@/types/runner.types";

const languages: { value: DrillLanguageId; label: string }[] = [
  { value: "python", label: "Python" },
  { value: "typescript", label: "TypeScript" }
];

const fileExtensions: Record<DrillLanguageId, string> = { python: "py", typescript: "ts" }

const pythonStatusLabels = { cold: "Python starts on first run", loading: "Loading Python…", ready: "Python ready" }

export function DrillWorkspace({ drill, next }: { drill: Drill; next: DrillSummary | null }) {
  const searchParams = useSearchParams();
  const [language, setLanguage] = useState<DrillLanguageId>(() => (searchParams.get("lang") === "typescript" ? "typescript" : "python"));
  const starter = drill.languages[language].starter;
  const [code, setCode] = useDraft(drill.id, language, starter);
  const [undo, setUndo] = useState<{ language: DrillLanguageId; code: string } | null>(null);
  const [blockedCode, setBlockedCode] = useState<string | null>(null);
  const editorRef = useRef<CodeEditorHandle>(null);
  const countedRef = useRef<string | null>(null);
  const { state, run } = useDrillRunner(drill);
  const pythonStatus = usePythonStatus();
  const modifierKey = useModifierKey();
  const progress = useProgress();
  const status = drillStatus(progress, drill.id);
  const otherLanguage: DrillLanguageId = language === "python" ? "typescript" : "python";
  const attempts = progress.drills[drill.id]?.[language]?.attempts ?? 0;
  const offerSolution = attempts >= 2 && !status[language];
  const passedHere = state.status === "done" && state.result.passed && state.result.language === language;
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
    const fingerprint = `${result.language}\n${state.code}`;
    const counted = state.code.trim() !== drill.languages[result.language].starter.trim() && countedRef.current !== fingerprint;
    if (counted) countedRef.current = fingerprint;
    recordRun({ drillId: drill.id, language: result.language, passed: result.passed, counted, at: new Date() });
  }, [drill, state]);

  const runTests = () => {
    if (syntaxIssue && syntaxCheck.checked) {
      setBlockedCode(code);
      editorRef.current?.focusLine(syntaxIssue.line);
      return;
    }
    setBlockedCode(null);
    run(language, code);
  }

  const resetCode = () => {
    if (code === starter) return;
    setUndo({ language, code });
    setCode(starter);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ToggleGroup
          aria-label="Language"
          variant="outline"
          spacing={0}
          value={[language]}
          onValueChange={(value) => {
            const picked = languages.find((option) => option.value === value[0]);
            if (picked) setLanguage(picked.value);
          }}
        >
          {languages.map((option) => (
            <ToggleGroupItem key={option.value} value={option.value}>{option.label}</ToggleGroupItem>
          ))}
        </ToggleGroup>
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
        path={`${drill.id}.${fileExtensions[language]}`}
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
            <DrillResults
              drill={drill}
              language={language}
              code={code}
              state={state}
              blocked={blocked}
              onFocusLine={(line) => editorRef.current?.focusLine(line)}
            />
            {passedHere && (
              <div className="flex flex-col gap-3 rounded-lg border border-success/30 bg-success/8 p-3">
                <div className="flex items-center gap-3">
                  <span key={state.code} className="relative grid size-9 shrink-0 place-items-center rounded-full bg-success/15 text-success">
                    <CheckIcon aria-hidden className="size-5 animate-in zoom-in-50 duration-300 motion-reduce:animate-none"/>
                    {[-60, -20, 20, 60, 100].map((angle) => <span key={angle} aria-hidden className="spark" style={{ "--angle": `${angle}deg` } as CSSProperties}/>)}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="font-medium">{`Solved in ${languageLabels[language]}`}</p>
                    <p className="text-sm text-muted-foreground">
                      {status[otherLanguage] ? "Solved in both languages. This drill is done." : `Same drill in ${languageLabels[otherLanguage]} next, while the idea is fresh.`}
                    </p>
                  </div>
                  <DrillStatusMarks status={status}/>
                </div>
                <div className="flex flex-wrap gap-2">
                {!status[otherLanguage] && (
                  <Button onClick={() => setLanguage(otherLanguage)}>{`Now solve it in ${languageLabels[otherLanguage]}`}</Button>
                )}
                {next
                  ? (
                    <Link href={`/drills/${next.id}`} className={buttonVariants({ variant: status[otherLanguage] ? "default" : "outline" })}>
                      {`Next step: ${next.title}`}
                      <span aria-hidden> →</span>
                    </Link>
                  )
                  : status[otherLanguage] && <Link href="/" className={buttonVariants()}>Path complete: pick another topic</Link>}
                </div>
              </div>
            )}
            {offerSolution && !passedHere && (
              <details className="rounded-lg border px-3 py-2 text-sm">
                <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Stuck? Show a reference solution</summary>
                <pre className="mt-2 overflow-auto rounded-md bg-background/60 p-3 font-mono text-xs leading-relaxed">{drill.languages[language].solution}</pre>
              </details>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
