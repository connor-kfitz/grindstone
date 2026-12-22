"use client";

import { DrillStatusMarks } from "@/components/home/drill-status-marks";
import { useProgress } from "@/hooks/use-progress";
import { problemStatus } from "@/lib/helpers";
import type { Problem } from "@/types/problem.types";

export function ProblemHeaderStatus({ problem }: { problem: Problem }) {
  const progress = useProgress();
  return <DrillStatusMarks status={problemStatus(progress, problem)}/>;
}
