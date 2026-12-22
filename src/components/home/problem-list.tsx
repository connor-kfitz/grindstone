import Link from "next/link";

import { ArrowRightIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import { difficultyLabel, languageIds, languageLabel, pluralize, problemLevelState, problemProgressLabel } from "@/lib/helpers";
import type { ProblemSummary } from "@/types/problem.types";
import type { ProgressData } from "@/types/progress.types";

export function ProblemList({ problems, progress }: { problems: ProblemSummary[]; progress: ProgressData }) {
  if (problems.length === 0) return null;

  return (
    <section aria-labelledby="problems-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-0.5">
        <h2 id="problems-heading" className="text-lg font-semibold tracking-tight">Problems</h2>
        <p className="text-sm text-muted-foreground">{`${pluralize(problems.length, "problem")}, each growing one class level by level. Pass a level to unlock the next.`}</p>
      </div>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {problems.map((problem) => (
          <li key={problem.id}>
            <Link
              href={`/problems/${problem.id}`}
              className="group/card flex h-full flex-col gap-4 rounded-xl border bg-card p-4 outline-none transition-colors hover:border-foreground/25 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-medium">{problem.title}</span>
                  <ArrowRightIcon aria-hidden className="size-4 text-muted-foreground transition-transform group-hover/card:translate-x-0.5"/>
                </span>
                <span className="text-sm leading-relaxed text-muted-foreground">{problem.summary}</span>
              </span>
              <span className="flex flex-wrap gap-1">
                {[pluralize(problem.levels.length, "level"), difficultyLabel(problem.difficulty), ...problem.tags].map((badge) => (
                  <Badge key={badge} variant="outline" className="h-4.5 px-1.5 text-[0.7rem] text-muted-foreground">{badge}</Badge>
                ))}
              </span>
              <span className="mt-auto flex flex-col gap-2.5">
                {languageIds.map((language) => {
                  const levels = problemLevelState(progress, problem, language);
                  return (
                    <Progress
                      key={language}
                      value={(levels.passed / levels.total) * 100}
                      getAriaValueText={() => `${languageLabel(language)}: ${problemProgressLabel(levels)}`}
                      className="gap-1.5 [&_[data-slot=progress-indicator]]:bg-success [&_[data-slot=progress-track]]:h-1.5"
                    >
                      <ProgressLabel className="text-xs font-normal text-muted-foreground">{languageLabel(language)}</ProgressLabel>
                      <ProgressValue className="text-xs text-foreground tabular-nums">{() => problemProgressLabel(levels)}</ProgressValue>
                    </Progress>
                  );
                })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
