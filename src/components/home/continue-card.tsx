import Link from "next/link";

import { ArrowRightIcon, PlayIcon, RotateCwIcon, SparklesIcon } from "lucide-react";

import { DrillStatusMarks } from "@/components/home/drill-status-marks";
import { TopicIcon } from "@/components/home/topic-icon";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { drillStatus, languageLabels, topicLabel } from "@/lib/helpers";
import type { ProgressData, SuggestedDrill } from "@/types/progress.types";

const states = {
  start: { label: "Start here", Icon: PlayIcon },
  continue: { label: "Continue where you left off", Icon: RotateCwIcon },
  next: { label: "Next up", Icon: ArrowRightIcon }
}

export function ContinueCard({ suggestion, progress, ready }: { suggestion: SuggestedDrill | null; progress: ProgressData; ready: boolean }) {
  const state = suggestion ? states[suggestion.kind] : null;
  const regionLabel = !ready ? "Up next" : state ? state.label : "All caught up";

  return (
    <Card role="region" aria-label={regionLabel} data-topic={suggestion?.drill.topic ?? "loops"} className="relative isolate md:col-span-2 lg:col-span-1">
      <div aria-hidden className="pointer-events-none absolute -top-28 -right-20 -z-10 size-80 rounded-full bg-(--topic)/20 blur-3xl"/>
      <div aria-hidden className="pointer-events-none absolute -bottom-32 left-10 -z-10 size-64 rounded-full bg-brand/10 blur-3xl"/>
      <CardContent className="flex h-full flex-col gap-4">
        {!ready && <div aria-hidden className="h-32 animate-pulse rounded-lg bg-muted/50"/>}
        {ready && !suggestion && (
          <div className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-balance">
              <SparklesIcon aria-hidden className="size-5 text-brand"/>
              All caught up
            </h2>
            <p className="max-w-prose text-sm text-muted-foreground">Every drill is solved in both languages. Pick a random one to keep the reps going.</p>
          </div>
        )}
        {ready && suggestion && state && (
          <>
            <div className="flex items-start gap-3">
              <TopicIcon topic={suggestion.drill.topic} className="mt-0.5 size-9 rounded-lg [&_svg]:size-5"/>
              <div className="flex min-w-0 flex-col gap-1.5">
                <h2 className="text-2xl font-semibold tracking-tight text-balance">{suggestion.drill.title}</h2>
                <p className="line-clamp-2 max-w-prose text-sm leading-relaxed text-muted-foreground">{suggestion.drill.prompt}</p>
              </div>
            </div>
            <div className="mt-auto flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="border-brand/30 bg-brand/15 text-brand">
                  <state.Icon data-icon="inline-start"/>
                  {state.label}
                </Badge>
                <Badge variant="outline" className="border-(--topic)/30 text-(--topic)">{topicLabel(suggestion.drill.topic)}</Badge>
                <Badge variant="outline">{suggestion.drill.difficulty}</Badge>
                <DrillStatusMarks status={drillStatus(progress, suggestion.drill.id)}/>
              </div>
              <Link
                href={`/drills/${suggestion.drill.id}?lang=${suggestion.language}`}
                className={buttonVariants({ size: "lg", className: "self-start shadow-[0_6px_20px_-6px] shadow-brand/50" })}
              >
                {`${suggestion.kind === "continue" ? "Continue" : "Start"} in ${languageLabels[suggestion.language]}`}
                <ArrowRightIcon data-icon="inline-end"/>
              </Link>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
