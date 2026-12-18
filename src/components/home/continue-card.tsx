import Link from "next/link";

import { ArrowRightIcon, SparklesIcon } from "lucide-react";

import { DrillStatusMarks } from "@/components/home/drill-status-marks";
import { TopicIcon } from "@/components/home/topic-icon";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { difficultyLabel, drillStatus, everyLanguagePhrase, inPathOrder, isFullySolved, languageLabel, topicLabel } from "@/lib/helpers";
import type { DrillSummary } from "@/types/drill.types";
import type { ProgressData, SuggestedDrill } from "@/types/progress.types";

const states = {
  start: { label: "Start here" },
  continue: { label: "Continue where you left off" },
  next: { label: "Next up" }
}

function PathRail({ drills, current, progress }: { drills: DrillSummary[]; current: DrillSummary; progress: ProgressData }) {
  const done = drills.filter((drill) => isFullySolved(drillStatus(progress, drill.id))).length;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">
        <span className="font-medium text-(--topic)">{topicLabel(current.topic)}</span>
        {` · Step ${current.step} of ${drills.length} · ${done} done`}
      </p>
      <ol aria-hidden className="flex items-center gap-1">
        {drills.map((drill) => {
          const solved = isFullySolved(drillStatus(progress, drill.id));
          const isCurrent = drill.id === current.id;
          return (
            <li
              key={drill.id}
              className={`h-1.5 flex-1 rounded-full ${solved ? "bg-(--topic)" : isCurrent ? "bg-(--topic)/60 ring-2 ring-(--topic)/30" : "bg-(--topic)/15"}`}
            />
          );
        })}
      </ol>
    </div>
  );
}

export function ContinueCard({ suggestion, drills, progress, ready }: { suggestion: SuggestedDrill | null; drills: DrillSummary[]; progress: ProgressData; ready: boolean }) {
  const state = suggestion ? states[suggestion.kind] : null;
  const path = suggestion ? inPathOrder(drills.filter((drill) => drill.topic === suggestion.drill.topic)) : [];
  const regionLabel = !ready ? "Up next" : state ? state.label : "All caught up";

  return (
    <Card role="region" aria-label={regionLabel} data-topic={suggestion?.drill.topic ?? "loops"} className="md:col-span-2 lg:col-span-1">
      <CardContent className="flex h-full flex-col gap-4">
        {!ready && <div aria-hidden className="h-32 animate-pulse rounded-lg bg-muted/50"/>}
        {ready && !suggestion && (
          <div className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-balance">
              <SparklesIcon aria-hidden className="size-5 text-brand"/>
              All caught up
            </h2>
            <p className="max-w-prose text-sm text-muted-foreground">{`Every drill is solved in ${everyLanguagePhrase}. Pick a random one to keep the reps going.`}</p>
          </div>
        )}
        {ready && suggestion && state && (
          <>
            <div className="flex items-start gap-3">
              <TopicIcon topic={suggestion.drill.topic} className="mt-0.5 size-9 rounded-lg [&_svg]:size-5"/>
              <div className="flex min-w-0 flex-col gap-1.5">
                <h2 className="text-2xl font-semibold tracking-tight text-balance">{suggestion.drill.title}</h2>
                <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">{suggestion.drill.prompt}</p>
              </div>
            </div>
            <div className="mt-auto flex flex-col gap-4">
              <PathRail drills={path} current={suggestion.drill} progress={progress}/>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                href={`/drills/${suggestion.drill.id}?lang=${suggestion.language}`}
                className={buttonVariants({ size: "lg", className: "self-start" })}
              >
                  {`${suggestion.kind === "continue" ? "Continue" : "Start"} in ${languageLabel(suggestion.language)}`}
                  <ArrowRightIcon data-icon="inline-end"/>
                </Link>
                {suggestion.drill.difficulty !== "easy" && <Badge variant="outline" className="text-muted-foreground">{difficultyLabel(suggestion.drill.difficulty)}</Badge>}
                <DrillStatusMarks status={drillStatus(progress, suggestion.drill.id)}/>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
