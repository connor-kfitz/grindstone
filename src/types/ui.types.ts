import type { Monaco, OnMount } from "@monaco-editor/react";
import type { ReactNode } from "react";
import type { CodeIssue, DrillLanguageId } from "@/types/runner.types";

export interface CodeEditorProps {
  label: string;
  description?: ReactNode;
  language: DrillLanguageId;
  path: string;
  value: string;
  onChange: (value: string) => void;
  issues?: CodeIssue[];
}

export interface MountedEditor {
  editor: Parameters<OnMount>[0];
  monaco: Monaco;
}
