"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { ActivityCard } from "@/components/home/activity-card";
import { ContinueCard } from "@/components/home/continue-card";
import { DrillList } from "@/components/home/drill-list";
import { ProblemList } from "@/components/home/problem-list";
import { ReviewCard } from "@/components/home/review-card";
import { useProgress, useToday } from "@/hooks/use-progress";
import { defaultFilters, drillStatus, filterDrills, filtersFromParams, filtersToQuery, scheduledReviews, solvedCounts, suggestDrill, topicSummaries } from "@/lib/helpers";
import type { DrillSummary } from "@/types/drill.types";
import type { ProblemSummary } from "@/types/problem.types";
import type { DrillFilters } from "@/types/progress.types";

export function HomeDashboard({ drills, problems, filters = defaultFilters, onFiltersChange }: { drills: DrillSummary[]; problems: ProblemSummary[]; filters?: DrillFilters; onFiltersChange?: (filters: DrillFilters) => void }) {
  const progress = useProgress();
  const today = useToday();
  const visible = filterDrills(drills, progress, filters);
  const statuses = drills.map((drill) => drillStatus(progress, drill.id));
  const solved = solvedCounts(statuses);

  return (
    <>
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <ContinueCard suggestion={suggestDrill(drills, progress)} drills={drills} progress={progress} ready={today !== null}/>
        <ActivityCard progress={progress} today={today} solved={solved} total={drills.length}/>
      </div>
      <ReviewCard reviews={scheduledReviews(drills, progress)} today={today}/>
      <ProblemList problems={problems} progress={progress}/>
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

export function UrlHomeDashboard({ drills, problems }: { drills: DrillSummary[]; problems: ProblemSummary[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return (
    <HomeDashboard
      drills={drills}
      problems={problems}
      filters={filtersFromParams(searchParams)}
      onFiltersChange={(next) => router.replace(`${pathname}${filtersToQuery(next)}`, { scroll: false })}
    />
  );
}
