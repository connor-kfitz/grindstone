import type { Drill, DrillTest } from "@/types/drill.types";

export type JsonValue = DrillTest["expected"];

export type DrillLanguageId = "python" | "typescript";

export interface TestOutcome {
  args: JsonValue[];
  expected: JsonValue;
  label?: string | undefined;
  passed: boolean;
  actual?: JsonValue;
  error?: string;
}

export interface DrillRunResult {
  language: DrillLanguageId;
  passed: boolean;
  outcomes: TestOutcome[];
}

export interface RunRequest {
  id: number;
  language: DrillLanguageId;
  drill: Drill;
  code: string;
}

export type RunnerMessage =
  | { kind: "started"; id: number }
  | { kind: "finished"; id: number; result: DrillRunResult }
  | { kind: "failed"; id: number; error: string }

export type RunState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "running" }
  | { status: "done"; result: DrillRunResult }
  | { status: "error"; message: string }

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
