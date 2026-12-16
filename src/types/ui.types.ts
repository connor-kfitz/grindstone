import type { ReactNode } from "react";
import type { ButtonProps as AriaButtonProps, RadioGroupProps as AriaRadioGroupProps, TextAreaProps, TextFieldProps } from "react-aria-components";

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

export interface TextAreaFieldProps extends Omit<TextFieldProps, "className" | "children"> {
  label: string;
  description?: ReactNode;
  textAreaProps?: Omit<TextAreaProps, "className">;
  monospace?: boolean;
}
