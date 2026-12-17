import { cn } from "cn";

import { BoxIcon, BracketsIcon, GitBranchIcon, QuoteIcon, RepeatIcon } from "lucide-react";

import type { DrillTopic } from "@/types/drill.types";

const icons = {
  loops: RepeatIcon,
  conditionals: GitBranchIcon,
  collections: BracketsIcon,
  strings: QuoteIcon,
  classes: BoxIcon
}

export function TopicIcon({ topic, className }: { topic: DrillTopic; className?: string }) {
  const Icon = icons[topic];
  return (
    <span
      aria-hidden
      data-topic={topic}
      className={cn("inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-(--topic)/15 text-(--topic) ring-1 ring-(--topic)/25 [&_svg]:size-4", className)}
    >
      <Icon/>
    </span>
  );
}
