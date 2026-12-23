import type { Monaco, OnMount } from "@monaco-editor/react";
import type { ReactNode, Ref } from "react";
import type { Drill } from "@/types/drill.types";
import type { Problem, ProblemRunResult } from "@/types/problem.types";
import type { FlashResult, ProblemLevelState } from "@/types/progress.types";
import type { CodeEditorHandle, CodeIssue, DrillLanguageId, RunState } from "@/types/runner.types";

export interface CodeEditorProps {
  ref?: Ref<CodeEditorHandle>;
  label: string;
  description?: ReactNode;
  language: DrillLanguageId;
  path: string;
  value: string;
  onChange: (value: string) => void;
  issues?: CodeIssue[];
  onRun?: () => void;
  onReady?: () => void;
  readOnly?: boolean;
  siblings?: { path: string; value: string }[];
}

export interface DrillResultsProps {
  drill: Drill;
  language: DrillLanguageId;
  code: string;
  state: RunState;
  blocked: CodeIssue | null;
  onFocusLine: (line: number) => void;
}

export interface FlashDrillProps {
  drill: Drill;
  language: DrillLanguageId;
  position: number;
  total: number;
  onNext: (result: FlashResult) => void;
}

export interface MountedEditor {
  editor: Parameters<OnMount>[0];
  monaco: Monaco;
}

export interface ProblemLevelsProps {
  problem: Problem;
  language: DrillLanguageId;
  levels: ProblemLevelState;
}

export interface ProblemResultsProps {
  problem: Problem;
  language: DrillLanguageId;
  level: number;
  code: string;
  state: RunState<ProblemRunResult>;
  blocked: CodeIssue | null;
  onFocusLine: (line: number, file?: string) => void;
}
