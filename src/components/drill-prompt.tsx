"use client";

import { useDrillVariation } from "@/hooks/use-draft";
import type { Drill } from "@/types/drill.types";

export function PromptText({ parts }: { parts: string[] }) {
  return parts.map((part, index) => (index % 2 === 0 ? part : <strong key={index} className="font-medium text-foreground">{part}</strong>));
}

export function DrillPrompt({ drill }: { drill: Drill }) {
  const { promptParts } = useDrillVariation(drill);
  return (
    <p aria-live="polite" aria-atomic className="max-w-prose leading-relaxed text-muted-foreground">
      <PromptText parts={promptParts}/>
    </p>
  );
}
