"use client";

import { useState } from "react";

import { ActivityCard } from "@/components/home/activity-card";
import { ContinueCard } from "@/components/home/continue-card";
import { defaultFilters, DrillList } from "@/components/home/drill-list";
import { TopicFilters } from "@/components/home/topic-filters";
import { useProgress, useToday } from "@/hooks/use-progress";
import { drillStatus, filterDrills, isFullySolved, suggestDrill, topicSummaries } from "@/lib/helpers";
import type { DrillSummary } from "@/types/drill.types";
import type { DrillFilters } from "@/types/progress.types";

export function HomeDashboard({ drills }: { drills: DrillSummary[] }) {
  const progress = useProgress();
  const today = useToday();
  const [filters, setFilters] = useState<DrillFilters>(defaultFilters);
  const visible = filterDrills(drills, progress, filters);
  const solved = drills.filter((drill) => isFullySolved(drillStatus(progress, drill.id))).length;

  return (
    <>
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <ContinueCard suggestion={suggestDrill(drills, progress)} progress={progress} ready={today !== null}/>
        <ActivityCard progress={progress} today={today} solved={solved} total={drills.length}/>
      </div>
      <TopicFilters summaries={topicSummaries(drills, progress)} selected={filters.topic} onSelect={(topic) => setFilters({ ...filters, topic })}/>
      <DrillList drills={visible} shown={visible.length} total={drills.length} progress={progress} filters={filters} onFiltersChange={setFilters}/>
    </>
  );
}
