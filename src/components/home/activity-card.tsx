import { FlameIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import { activityWeeks, currentStreak, languageIds, languageLabels, pluralize } from "@/lib/helpers";
import type { ProgressData } from "@/types/progress.types";
import type { DrillLanguageId } from "@/types/runner.types";

const heatmapWeeks = 16;

const tones = ["bg-muted", "bg-brand/35", "bg-brand/65", "bg-brand"];

function toneIndex(count: number) {
  if (count === 0) return 0;
  if (count === 1) return 1;
  return count <= 3 ? 2 : 3;
}

export function ActivityCard({ progress, today, solved, total }: { progress: ProgressData; today: Date | null; solved: Record<DrillLanguageId | "both", number>; total: number }) {
  const streak = today ? currentStreak(progress.days, today) : 0;
  const weeks = today ? activityWeeks(progress.days, today, heatmapWeeks) : [];
  const activeDays = weeks.flat().filter((day) => day.count > 0);
  const runs = activeDays.reduce((sum, day) => sum + day.count, 0);
  const lit = streak > 0;

  return (
    <Card role="region" aria-label="Activity">
      <CardContent className="flex flex-col gap-5">
        <h2 className="flex items-center gap-2.5">
          <span
            aria-hidden
            data-lit={lit}
            className="inline-flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground data-[lit=true]:bg-brand/15 data-[lit=true]:text-brand"
          >
            <FlameIcon className="size-5" fill={lit ? "currentColor" : "none"} fillOpacity={0.25}/>
          </span>
          <span className="text-3xl font-semibold tabular-nums">{today ? streak : "–"}</span>
          {" "}
          <span className="text-sm font-normal text-muted-foreground">day streak</span>
        </h2>
        <div className="flex flex-col gap-3">
          {languageIds.map((language) => (
            <Progress
              key={language}
              value={total === 0 ? 0 : (solved[language] / total) * 100}
              getAriaValueText={() => `${solved[language]} of ${total} drills`}
              className="gap-1.5 [&_[data-slot=progress-indicator]]:bg-success [&_[data-slot=progress-track]]:h-1.5"
            >
              <ProgressLabel className="font-normal text-muted-foreground">{`Solved in ${languageLabels[language]}`}</ProgressLabel>
              <ProgressValue className="text-foreground tabular-nums">{() => `${solved[language]}/${total}`}</ProgressValue>
            </Progress>
          ))}
          <p className="text-xs text-muted-foreground">{`${pluralize(solved.both, "drill")} solved in both languages`}</p>
        </div>
        <div className="flex flex-col gap-2">
          <div
            role="img"
            aria-label={today ? `${pluralize(runs, "practice run")} on ${pluralize(activeDays.length, "day")} in the last ${heatmapWeeks} weeks` : "Loading activity"}
            className="grid auto-cols-fr grid-flow-col grid-rows-7 gap-0.75"
          >
            {today
              ? weeks.flat().map((day) => (
                <span
                  key={day.date}
                  title={day.future ? undefined : `${day.date}: ${pluralize(day.count, "practice run")}`}
                  className={`aspect-square rounded-[3px] ${day.future ? "invisible" : tones[toneIndex(day.count)]}`}
                />
              ))
              : Array.from({ length: heatmapWeeks * 7 }, (_, index) => <span key={index} className="aspect-square rounded-[3px] bg-muted"/>)}
          </div>
          <div aria-hidden className="flex items-center gap-1 text-[0.7rem] text-muted-foreground">
            <span className="mr-0.5">Less</span>
            {tones.map((tone) => <span key={tone} className={`size-2.5 rounded-[2px] ${tone}`}/>)}
            <span className="ml-0.5">More</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
