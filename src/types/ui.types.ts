import type { Monaco, OnMount } from "@monaco-editor/react";
import type { ReactNode, Ref } from "react";
import type { Drill } from "@/types/drill.types";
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
}

export interface DrillResultsProps {
  drill: Drill;
  language: DrillLanguageId;
  code: string;
  state: RunState;
  blocked: CodeIssue | null;
  onFocusLine: (line: number) => void;
}

export interface MountedEditor {
  editor: Parameters<OnMount>[0];
  monaco: Monaco;
}
