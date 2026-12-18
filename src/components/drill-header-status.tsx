"use client";

import { DrillStatusMarks } from "@/components/home/drill-status-marks";
import { useProgress } from "@/hooks/use-progress";
import { drillStatus } from "@/lib/helpers";

export function DrillHeaderStatus({ drillId }: { drillId: string }) {
  const progress = useProgress();
  return <DrillStatusMarks status={drillStatus(progress, drillId)}/>;
}
