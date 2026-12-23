"use client";

import { CheckIcon, TimerOffIcon } from "lucide-react";

import { useEffect, useRef, useState } from "react";

import { PromptText } from "@/components/drill-prompt";
import { DrillResults } from "@/components/drill-results";
import { DrillSolution } from "@/components/drill-solution";
import { FlashClock } from "@/components/flash/flash-clock";
import { RunTestsButton } from "@/components/run-tests-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CodeEditor } from "@/components/ui/code-editor";
import { useCountdown } from "@/hooks/use-countdown";
import { useCheckedDrillRunner, usePythonStatus } from "@/hooks/use-drill-runner";
import { flashSeconds, languageInfo, languageLabel, pluralize, topicLabel } from "@/lib/helpers";
import { recordFlashResult } from "@/lib/progress";
import type { CodeEditorHandle } from "@/types/runner.types";
import type { FlashDrillProps } from "@/types/ui.types";

const totalMs = flashSeconds * 1000;

const announcedSeconds = [10, 30];

export function FlashDrill({ drill, language, position, total, onNext }: FlashDrillProps) {
  const { starter, solution } = drill.languages[language];
  const [code, setCode] = useState(starter);
  const [editorReady, setEditorReady] = useState(false);
  const [submittedAfterMs, setSubmittedAfterMs] = useState(0);
  const editorRef = useRef<CodeEditorHandle>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const outcomeRef = useRef<HTMLParagraphElement>(null);
  const recordedRef = useRef(false);
  const pythonStatus = usePythonStatus();
  const { state, runTests, issues, blocked, busy } = useCheckedDrillRunner(drill, language, code, editorRef);
  const passed = state.status === "done" && state.result.passed;
  const runtimeReady = language !== "python" || pythonStatus === "ready";
  const { startedAt, remainingMs, sync } = useCountdown(totalMs, { ready: editorReady && runtimeReady, stopped: passed });
  const started = remainingMs !== null;
  const timeUp = remainingMs === 0;
  const missed = timeUp && !busy && !passed;
  const locked = !started || timeUp || passed;
  const seconds = Math.ceil((remainingMs ?? totalMs) / 1000);
  const solvedSeconds = Math.max(1, Math.ceil(submittedAfterMs / 1000));
  const attempted = passed || code.trim() !== starter.trim();

  const announcedMark = announcedSeconds.find((mark) => seconds <= mark);
  const announcement = locked ? "" : announcedMark ? `${announcedMark} seconds left` : `Drill ${position} of ${total}: ${drill.title}. ${drill.prompt}`;
  const note = !started
    ? `The clock starts when ${editorReady ? languageLabel(language) : "the editor"} is ready.`
    : passed ? "Solved" : missed ? "Time's up" : timeUp ? "Time's up. Finishing your last run…" : "Time left";

  useEffect(() => {
    if (started) editorRef.current?.focusLine(2);
  }, [started]);

  useEffect(() => {
    if (passed) nextRef.current?.focus();
    if (missed) outcomeRef.current?.focus();
  }, [passed, missed]);

  useEffect(() => {
    if (!(passed || missed) || recordedRef.current) return;
    recordedRef.current = true;
    recordFlashResult({ drillId: drill.id, language, passed, attempted, at: new Date() });
  }, [attempted, drill.id, language, missed, passed]);

  const submit = () => {
    if (locked || busy || startedAt === null) return;
    const elapsedMs = Date.now() - startedAt;
    if (elapsedMs >= totalMs) {
      sync();
      return;
    }
    if (runTests()) setSubmittedAfterMs(elapsedMs);
  }

  return (
    <>
      <p aria-live="polite" className="sr-only">{announcement}</p>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10">
        <div className="contents lg:sticky lg:top-8 lg:flex lg:flex-col lg:gap-6 lg:self-start">
          <div className="sticky top-0 z-20 -mx-4 bg-background px-4 py-3 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:p-0">
            <FlashClock seconds={seconds} note={note} stopped={passed}/>
          </div>
          <header className="flex flex-col gap-3">
            <p data-topic={drill.topic} className="text-sm font-medium text-(--topic)">{`Drill ${position} of ${total} · ${topicLabel(drill.topic)} · ${languageLabel(language)}`}</p>
            <h1 className="text-2xl font-semibold tracking-tight text-balance">{drill.title}</h1>
            <p className="max-w-prose leading-relaxed text-muted-foreground">
              <PromptText parts={drill.promptParts}/>
            </p>
          </header>
        </div>
        <div className="flex flex-col gap-5">
          <CodeEditor
            ref={editorRef}
            label="Code"
            description="Tab indents. Press Esc, then Tab, to leave the editor."
            language={language}
            path={`flash/${drill.id}.${languageInfo[language].fileExtension}`}
            value={code}
            onChange={setCode}
            issues={issues}
            onRun={submit}
            onReady={() => setEditorReady(true)}
            readOnly={locked}
          />
          <div className="sticky bottom-0 z-20 -mx-4 border-t bg-background/95 px-4 py-3 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0">
            <RunTestsButton busy={busy} disabled={locked} onRun={submit}/>
          </div>
          <section aria-labelledby="flash-results-heading">
            <Card>
              <CardHeader>
                <CardTitle>
                  <h2 id="flash-results-heading">Results</h2>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {(passed || missed) && (
                  <div className={`flex flex-wrap items-center gap-3 rounded-lg border p-3 ${passed ? "border-success/30 bg-success/8" : "border-destructive/30 bg-destructive/5"}`}>
                    {passed ? <CheckIcon aria-hidden className="size-5 shrink-0 text-success"/> : <TimerOffIcon aria-hidden className="size-5 shrink-0 text-destructive"/>}
                    <p ref={outcomeRef} tabIndex={-1} className="min-w-0 flex-1 font-medium outline-none">
                      {passed ? `Solved in ${pluralize(solvedSeconds, "second")}` : "Time's up. This drill comes back for review tomorrow."}
                    </p>
                    <Button ref={nextRef} onClick={() => onNext({ passed, seconds: solvedSeconds })}>{position === total ? "See results" : "Next drill"}</Button>
                  </div>
                )}
                {missed && <DrillSolution summary="Show a reference solution" solution={solution}/>}
                {!(missed && state.status === "idle") && (
                  <DrillResults
                    drill={drill}
                    language={language}
                    code={code}
                    state={state}
                    blocked={blocked}
                    onFocusLine={(line) => editorRef.current?.focusLine(line)}
                  />
                )}
              </CardContent>
            </Card>
          </section>
        </div>
      </div>
    </>
  );
}
