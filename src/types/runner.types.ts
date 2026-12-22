import type { Drill, DrillTest } from "@/types/drill.types";
import type { Problem, ProblemRunResult, SourceFiles } from "@/types/problem.types";

export type JsonValue = DrillTest["expected"];

export type DrillLanguageId = "python" | "typescript";

export interface LanguageInfo {
  label: string;
  shortLabel: string;
  fileExtension: string;
}

export interface RunError {
  message: string;
  line: number | null;
  file?: string;
}

export interface TestOutcome {
  args: JsonValue[];
  expected: JsonValue;
  label?: string | undefined;
  passed: boolean;
  actual?: JsonValue;
  error?: RunError;
  output?: string;
}

export interface DrillRunResult {
  language: DrillLanguageId;
  passed: boolean;
  outcomes: TestOutcome[];
  loadError?: RunError;
}

export type RunTarget =
  | { kind: "drill"; drill: Drill }
  | { kind: "problem"; problem: Problem; level: number; files: SourceFiles }

export type RunResult = DrillRunResult | ProblemRunResult;

export interface RunRequest {
  kind: "run";
  id: number;
  language: DrillLanguageId;
  target: RunTarget;
  code: string;
}

export type RunnerRequest = RunRequest | { kind: "warm" }

export type RunnerMessage =
  | { kind: "started"; id: number }
  | { kind: "finished"; id: number; result: RunResult }
  | { kind: "failed"; id: number; error: string }
  | { kind: "ready" }
  | { kind: "unavailable" }

export type PythonRuntimeStatus = "cold" | "loading" | "ready";

export type RunState<Result extends RunResult = DrillRunResult> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "running" }
  | { status: "done"; result: Result; code: string }
  | { status: "error"; message: string }

export interface CodeEditorHandle {
  focusLine: (line: number) => void;
}

export interface CodeIssue {
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
  message: string;
}

export interface SyntaxCheckRequest {
  id: number;
  code: string;
}

export interface SyntaxCheckResponse {
  id: number;
  issue: CodeIssue | null;
}
