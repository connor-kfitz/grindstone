"use client";

import { ShuffleIcon } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { useProgress } from "@/hooks/use-progress";
import { drillStatus, isFullySolved } from "@/lib/helpers";
import type { DrillSummary } from "@/types/drill.types";

export function RandomDrillButton({ drills }: { drills: DrillSummary[] }) {
  const router = useRouter();
  const progress = useProgress();

  function openRandomDrill() {
    const unsolved = drills.filter((drill) => !isFullySolved(drillStatus(progress, drill.id)));
    const pool = unsolved.length > 0 ? unsolved : drills;
    const drill = pool[Math.floor(Math.random() * pool.length)];
    if (drill) router.push(`/drills/${drill.id}`);
  }

  return (
    <Button variant="outline" onClick={openRandomDrill}>
      <ShuffleIcon data-icon="inline-start" className="text-brand"/>
      Random drill
    </Button>
  );
}
