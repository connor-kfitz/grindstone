"use client";

import { Label, Text, TextArea, TextField } from "react-aria-components";

import type { TextAreaFieldProps } from "@/types/ui.types";

export function TextAreaField({ label, description, textAreaProps, monospace = false, ...props }: TextAreaFieldProps) {
  return (
    <TextField {...props} className="flex flex-col gap-1.5">
      <Label className="text-xs font-medium uppercase tracking-wider text-muted">{label}</Label>
      <TextArea
        {...textAreaProps}
        className={`min-h-64 resize-y rounded-md border border-border bg-surface p-3 text-sm leading-relaxed text-foreground outline-none transition-colors placeholder:text-muted hover:border-border-strong focus-visible:border-accent focus-visible:ring-1 focus-visible:ring-accent ${monospace ? "font-mono" : ""}`}
      />
      {description && <Text slot="description" className="text-xs text-muted">{description}</Text>}
    </TextField>
  );
}
