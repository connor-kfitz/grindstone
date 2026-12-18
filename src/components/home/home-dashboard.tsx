"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { ActivityCard } from "@/components/home/activity-card";
import { ContinueCard } from "@/components/home/continue-card";
import { DrillList } from "@/components/home/drill-list";
import { useProgress, useToday } from "@/hooks/use-progress";
import { defaultFilters, drillStatus, filterDrills, filtersFromParams, filtersToQuery, isFullySolved, suggestDrill, topicSummaries } from "@/lib/helpers";
import type { DrillSummary } from "@/types/drill.types";
import type { DrillFilters } from "@/types/progress.types";

export function HomeDashboard({ drills, filters = defaultFilters, onFiltersChange }: { drills: DrillSummary[]; filters?: DrillFilters; onFiltersChange?: (filters: DrillFilters) => void }) {
  const progress = useProgress();
  const today = useToday();
  const visible = filterDrills(drills, progress, filters);
  const statuses = drills.map((drill) => drillStatus(progress, drill.id));
  const solved = { both: statuses.filter(isFullySolved).length, python: statuses.filter((status) => status.python).length, typescript: statuses.filter((status) => status.typescript).length }

  return (
    <>
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <ContinueCard suggestion={suggestDrill(drills, progress)} drills={drills} progress={progress} ready={today !== null}/>
        <ActivityCard progress={progress} today={today} solved={solved} total={drills.length}/>
      </div>
      <DrillList
        drills={visible}
        allDrills={drills}
        total={drills.length}
        progress={progress}
        summaries={topicSummaries(drills, progress)}
        filters={filters}
        onFiltersChange={onFiltersChange ?? (() => undefined)}
      />
    </>
  );
}

export function UrlHomeDashboard({ drills }: { drills: DrillSummary[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return (
    <HomeDashboard
      drills={drills}
      filters={filtersFromParams(searchParams)}
      onFiltersChange={(next) => router.replace(`${pathname}${filtersToQuery(next)}`, { scroll: false })}
    />
  );
}
