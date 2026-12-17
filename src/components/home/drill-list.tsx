import Link from "next/link";

import { XIcon } from "lucide-react";

import { DrillStatusMarks } from "@/components/home/drill-status-marks";
import { TopicIcon } from "@/components/home/topic-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { drillStatus, drillTopics, topicLabel } from "@/lib/helpers";
import type { DrillSummary } from "@/types/drill.types";
import type { DifficultyFilter, DrillFilters, ProgressData, StatusFilter } from "@/types/progress.types";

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

export const defaultFilters: DrillFilters = { topic: null, difficulty: "any", status: "all" }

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
      {options.map((option) => <ToggleGroupItem key={option.value} value={option.value}>{option.label}</ToggleGroupItem>)}
    </ToggleGroup>
  );
}

export function DrillList({ drills, shown, total, progress, filters, onFiltersChange }: {
  drills: DrillSummary[];
  shown: number;
  total: number;
  progress: ProgressData;
  filters: DrillFilters;
  onFiltersChange: (filters: DrillFilters) => void;
}) {
  const groups = drillTopics
    .map(({ topic, label }) => ({ topic, label, drills: drills.filter((drill) => drill.topic === topic) }))
    .filter((group) => group.drills.length > 0);
  const filtered = filters.topic !== null || filters.difficulty !== "any" || filters.status !== "all";

  return (
    <section aria-labelledby="drills-heading" className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <h2 id="drills-heading" className="text-lg font-semibold tracking-tight">Drills</h2>
          <p role="status" className="text-sm text-muted-foreground">
            {filtered ? `${shown} of ${total} drills` : `${total} drills, each in Python and TypeScript`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {filters.topic && (
            <Button variant="outline" size="sm" data-topic={filters.topic} className="border-(--topic)/50 bg-(--topic)/12 text-(--topic) hover:bg-(--topic)/20 hover:text-(--topic)" onClick={() => onFiltersChange({ ...filters, topic: null })}>
              {topicLabel(filters.topic)}
              <XIcon data-icon="inline-end"/>
              <span className="sr-only">Clear topic</span>
            </Button>
          )}
          <FilterGroup label="Difficulty" options={difficultyOptions} value={filters.difficulty} onChange={(difficulty) => onFiltersChange({ ...filters, difficulty })}/>
          <FilterGroup label="Status" options={statusOptions} value={filters.status} onChange={(status) => onFiltersChange({ ...filters, status })}/>
        </div>
      </div>

      {groups.length === 0 && (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed p-6">
          <p className="text-sm text-muted-foreground">No drills match these filters.</p>
          <Button variant="outline" size="sm" onClick={() => onFiltersChange(defaultFilters)}>Clear filters</Button>
        </div>
      )}

      {groups.map((group) => (
        <div key={group.topic} data-topic={group.topic} className="flex flex-col gap-2.5">
          <h3 id={`topic-${group.topic}`} className="flex items-center gap-2 text-sm font-medium">
            <TopicIcon topic={group.topic} className="size-6 [&_svg]:size-3.5"/>
            {group.label}
            <span className="text-xs font-normal text-muted-foreground tabular-nums">{group.drills.length}</span>
          </h3>
          <ol aria-labelledby={`topic-${group.topic}`} className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {group.drills.map((drill) => (
              <li key={drill.id}>
                <Link
                  href={`/drills/${drill.id}`}
                  className="group/row flex h-full flex-col gap-2 rounded-lg border bg-card px-3 py-2.5 outline-none transition-colors hover:border-(--topic)/45 hover:bg-(--topic)/6 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-(--topic)/40 text-xs text-(--topic) tabular-nums">
                        <span className="sr-only">Step </span>{drill.step}
                      </span>
                      <span className="font-medium transition-colors group-hover/row:text-(--topic)">{drill.title}</span>
                    </span>
                    <DrillStatusMarks status={drillStatus(progress, drill.id)}/>
                  </span>
                  <span className="flex flex-wrap gap-1">
                    <Badge variant="secondary">{drill.difficulty}</Badge>
                    {drill.tags.map((tag) => <Badge key={tag} variant="outline">{tag}</Badge>)}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}
