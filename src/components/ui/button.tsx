"use client";

import { Button as AriaButton } from "react-aria-components";

import type { ButtonProps, ButtonVariant } from "@/types/ui.types";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-foreground hover:bg-accent-hover",
  secondary: "border border-border-strong bg-surface text-foreground hover:bg-surface-raised"
}

export function Button({ variant = "secondary", ...props }: ButtonProps) {
  return (
    <AriaButton
      {...props}
      className={`inline-flex h-9 cursor-default items-center gap-2 rounded-md px-4 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background pressed:translate-y-px disabled:opacity-50 ${variants[variant]}`}
    />
  );
}
