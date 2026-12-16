"use client";

import { Radio, RadioGroup } from "react-aria-components";

import type { SegmentedRadioGroupProps } from "@/types/ui.types";

export function SegmentedRadioGroup<Value extends string>({ label, options, value, onChange, ...props }: SegmentedRadioGroupProps<Value>) {
  return (
    <RadioGroup
      {...props}
      aria-label={label}
      orientation="horizontal"
      value={value}
      onChange={(next) => {
        const match = options.find((option) => option.value === next);
        if (match) onChange(match.value);
      }}
      className="inline-flex w-fit rounded-md border border-border bg-surface p-0.5"
    >
      {options.map((option) => (
        <Radio
          key={option.value}
          value={option.value}
          className="cursor-default rounded px-3 py-1 font-mono text-sm text-muted outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-accent selected:bg-surface-raised selected:text-foreground selected:shadow-[inset_0_-2px_0_var(--color-accent)]"
        >
          {option.label}
        </Radio>
      ))}
    </RadioGroup>
  );
}
