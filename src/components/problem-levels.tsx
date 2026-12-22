import { CheckIcon, LockIcon } from "lucide-react";

import { methodSignature } from "@/lib/helpers";
import type { ProblemLevelsProps } from "@/types/ui.types";

export function ProblemLevels({ problem, language, levels }: ProblemLevelsProps) {
  return (
    <ol aria-label="Levels" className="flex flex-col gap-3">
      {problem.levels.map((level, index) => {
        const number = index + 1;
        const passed = number <= levels.passed;
        const current = number === levels.current;
        const heading = `Level ${number}: ${level.title}`;

        if (number > levels.current) {
          return (
            <li key={number} className="flex items-center gap-2.5 rounded-lg border border-dashed px-4 py-3 text-sm text-muted-foreground">
              <LockIcon aria-hidden className="size-4"/>
              <span>{`Level ${number} · Locked. Pass level ${number - 1} to unlock it.`}</span>
            </li>
          );
        }

        const body = (
          <div className="flex flex-col gap-4">
            <p className="leading-relaxed whitespace-pre-line text-muted-foreground">{level.prompt}</p>
            {level.methods.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-medium">New methods</h3>
                <ul className="flex flex-col gap-2">
                  {level.methods.map((method) => (
                    <li key={method.name} className="flex flex-col gap-0.5 rounded-md border bg-background/40 px-3 py-2">
                      <code className="font-mono text-sm break-words">{methodSignature(method, language)}</code>
                      <span className="text-sm text-muted-foreground">{method.description}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );

        if (current) {
          return (
            <li key={number} id={`level-${number}`} tabIndex={-1} className="flex flex-col gap-3 rounded-lg border bg-card px-4 py-4 outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">{heading}</h2>
                <span className="text-xs font-medium text-muted-foreground">{passed ? "Passed" : "Current level"}</span>
              </div>
              {body}
            </li>
          );
        }

        return (
          <li key={number} className="rounded-lg border px-4 py-3">
            <details className="group">
              <summary className="flex cursor-pointer items-center gap-2 text-sm">
                <CheckIcon aria-hidden className="size-4 text-success"/>
                <span className="font-medium">{heading}</span>
                <span className="sr-only">(passed)</span>
              </summary>
              <div className="mt-3">{body}</div>
            </details>
          </li>
        );
      })}
    </ol>
  );
}
