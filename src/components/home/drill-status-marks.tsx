import { CheckIcon } from "lucide-react";

import { languageIds, languageLabels } from "@/lib/helpers";
import type { DrillStatus } from "@/types/progress.types";

const shortLabels = { python: "Py", typescript: "TS" }

export function DrillStatusMarks({ status }: { status: DrillStatus }) {
  return (
    <span className="flex shrink-0 gap-1">
      {languageIds.map((language) => (
        <span
          key={language}
          data-solved={status[language]}
          className="inline-flex h-5 items-center gap-0.5 rounded-md border px-1.5 font-mono text-[0.7rem] text-muted-foreground data-[solved=true]:border-success/40 data-[solved=true]:bg-success/10 data-[solved=true]:text-success"
        >
          {status[language] && <CheckIcon aria-hidden className="size-3"/>}
          <span aria-hidden>{shortLabels[language]}</span>
          <span className="sr-only">{`${languageLabels[language]} ${status[language] ? "solved" : "not solved"}`}</span>
        </span>
      ))}
    </span>
  );
}
