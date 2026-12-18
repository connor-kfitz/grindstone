import Link from "next/link";

import { DrillStatusMarks } from "@/components/home/drill-status-marks";
import { TopicFilters } from "@/components/home/topic-filters";
import { TopicIcon } from "@/components/home/topic-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { defaultFilters, drillBadges, drillStatus, drillTopics, isFiltered, isFullySolved, nextStepIn } from "@/lib/helpers";
import type { DrillSummary } from "@/types/drill.types";
import type { DifficultyFilter, DrillFilters, ProgressData, StatusFilter, TopicSummary } from "@/types/progress.types";

const difficultyOptions: { value: DifficultyFilter; label: string }[] = [
  { value: "any", label: "Any" },
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" }
];

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unsolved", label: "Unsolved" },
  { value: "solved", label: "Solved" }
];

function FilterGroup<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <ToggleGroup
      aria-label={label}
      variant="outline"
      size="sm"
      spacing={0}
      value={[value]}
      onValueChange={(next) => {
        const option = options.find((candidate) => candidate.value === next[0]);
        if (option) onChange(option.value);
      }}
    >
      {options.map((option) => <ToggleGroupItem key={option.value} value={option.value} className="max-sm:h-9 max-sm:px-3">{option.label}</ToggleGroupItem>)}
    </ToggleGroup>
  );
}

function StepMarker({ step, state }: { step: number; state: "done" | "started" | "here" | "later" }) {
  const tone = {
    done: "border-(--topic) bg-(--topic) text-background",
    started: "border-(--topic)/70 bg-background text-(--topic)",
    here: "border-(--topic) bg-background text-(--topic) ring-3 ring-(--topic)/25",
    later: "border-border bg-background text-muted-foreground"
  }[state];
  return (
    <span className={`relative z-10 flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full border px-1.5 text-xs font-medium tabular-nums ${tone}`}>
      <span className="sr-only">Step </span>{step}
    </span>
  );
}

export function DrillList({ drills, allDrills, total, progress, summaries, filters, onFiltersChange }: {
  drills: DrillSummary[];
  allDrills: DrillSummary[];
  total: number;
  progress: ProgressData;
  summaries: TopicSummary[];
  filters: DrillFilters;
  onFiltersChange: (filters: DrillFilters) => void;
}) {
  const groups = drillTopics
    .map(({ topic, label }) => ({ topic, label, drills: drills.filter((drill) => drill.topic === topic) }))
    .filter((group) => group.drills.length > 0);
  const filtered = isFiltered(filters);

  return (
    <section aria-labelledby="drills-heading" className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <h2 id="drills-heading" className="text-lg font-semibold tracking-tight">Drills</h2>
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <span role="status">{filtered ? `${drills.length} of ${total} drills` : `${total} drills in ${drillTopics.length} paths, each in Python and TypeScript`}</span>
            {filtered && drills.length > 0 && (
              <Button variant="link" size="sm" className="h-auto px-0" onClick={() => onFiltersChange(defaultFilters)}>Clear filters</Button>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterGroup label="Status" options={statusOptions} value={filters.status} onChange={(status) => onFiltersChange({ ...filters, status })}/>
          <FilterGroup label="Difficulty" options={difficultyOptions} value={filters.difficulty} onChange={(difficulty) => onFiltersChange({ ...filters, difficulty })}/>
        </div>
      </div>

      <TopicFilters summaries={summaries} selected={filters.topic} onSelect={(topic) => onFiltersChange({ ...filters, topic })}/>

      {groups.length === 0 && (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed p-6">
          <p className="text-sm text-muted-foreground">No drills match these filters.</p>
          <Button variant="outline" size="sm" onClick={() => onFiltersChange(defaultFilters)}>Clear filters</Button>
        </div>
      )}

      <div className="grid gap-x-10 gap-y-8 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((group) => {
          const here = nextStepIn(allDrills.filter((drill) => drill.topic === group.topic), progress);
          return (
            <div key={group.topic} data-topic={group.topic} className="flex flex-col gap-2">
              <h3 id={`topic-${group.topic}`} className="flex items-center gap-2 px-2 text-sm font-medium">
                <TopicIcon topic={group.topic} className="size-6 [&_svg]:size-3.5"/>
                {group.label}
              </h3>
              <ol aria-labelledby={`topic-${group.topic}`} className="flex flex-col">
                {group.drills.map((drill) => {
                  const status = drillStatus(progress, drill.id);
                  const marker = isFullySolved(status) ? "done" : drill.id === here ? "here" : status.python || status.typescript ? "started" : "later";
                  const badges = drillBadges(drill);
                  return (
                    <li
                      key={drill.id}
                      className="relative before:absolute before:top-0 before:left-5 before:h-full before:w-px before:-translate-x-1/2 before:bg-(--topic)/25 first:before:top-1/2 first:before:h-1/2 last:before:h-1/2 only:before:hidden"
                    >
                      <Link
                        href={`/drills/${drill.id}`}
                        aria-current={marker === "here" ? "step" : undefined}
                        className="group/row flex items-start gap-3 rounded-lg px-2 py-2 outline-none transition-colors hover:bg-(--topic)/8 focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=step]:bg-(--topic)/8"
                      >
                        <StepMarker step={drill.step} state={marker}/>
                        <span className="flex min-w-0 flex-1 flex-col gap-1 pt-0.5">
                          <span className={`text-sm leading-snug font-medium transition-colors group-hover/row:text-(--topic) ${marker === "later" ? "text-foreground/85" : ""}`}>{drill.title}</span>
                          {badges.length > 0 && (
                            <span className="flex flex-wrap gap-1">
                              {badges.map((badge) => <Badge key={badge} variant="outline" className="h-4.5 px-1.5 text-[0.7rem] text-muted-foreground">{badge}</Badge>)}
                            </span>
                          )}
                        </span>
                        <span className="pt-0.5"><DrillStatusMarks status={status}/></span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        })}
      </div>
    </section>
  );
}
