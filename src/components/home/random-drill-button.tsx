"use client";

import { ShuffleIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { useProgress } from "@/hooks/use-progress";
import { drillStatus, filtersFromParams, isFullySolved, topicLabel } from "@/lib/helpers";
import type { DrillSummary } from "@/types/drill.types";
import type { DrillTopic } from "@/types/drill.types";

export function RandomDrillButton({ drills, topic = null }: { drills: DrillSummary[]; topic?: DrillTopic | null }) {
  const router = useRouter();
  const progress = useProgress();
  const inTopic = topic ? drills.filter((drill) => drill.topic === topic) : drills;
  const unsolved = inTopic.filter((drill) => !isFullySolved(drillStatus(progress, drill.id)));
  const label = `Random ${unsolved.length > 0 ? "unsolved " : ""}${topic ? `${topicLabel(topic).toLowerCase()} ` : ""}drill`;

  function openRandomDrill() {
    const pool = unsolved.length > 0 ? unsolved : inTopic;
    const drill = pool[Math.floor(Math.random() * pool.length)];
    if (drill) router.push(`/drills/${drill.id}`);
  }

  return (
    <Button variant="outline" onClick={openRandomDrill}>
      <ShuffleIcon data-icon="inline-start" className="text-brand"/>
      {label}
    </Button>
  );
}

export function UrlRandomDrillButton({ drills }: { drills: DrillSummary[] }) {
  const searchParams = useSearchParams();
  return <RandomDrillButton drills={drills} topic={filtersFromParams(searchParams).topic}/>;
}
