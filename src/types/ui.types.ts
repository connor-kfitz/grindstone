import type { Monaco, OnMount } from "@monaco-editor/react";
import type { ReactNode } from "react";
import type { ButtonProps as AriaButtonProps, RadioGroupProps as AriaRadioGroupProps } from "react-aria-components";
import type { CodeIssue, DrillLanguageId } from "@/types/runner.types";

export type ButtonVariant = "primary" | "secondary";

export interface ButtonProps extends Omit<AriaButtonProps, "className"> {
  variant?: ButtonVariant;
}

export interface RadioOption<Value extends string> {
  value: Value;
  label: string;
}

export interface SegmentedRadioGroupProps<Value extends string> extends Omit<AriaRadioGroupProps, "className" | "value" | "onChange" | "children"> {
  label: string;
  options: RadioOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
}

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
