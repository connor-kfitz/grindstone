import type { z } from "zod";

import type { drillSchema, drillTestSchema, drillTopicSchema, languageSchema } from "@/lib/drills";

export type Drill = z.infer<typeof drillSchema>;

export type DrillTest = z.infer<typeof drillTestSchema>;

export type DrillLanguage = z.infer<typeof languageSchema>;

export type DrillTopic = z.infer<typeof drillTopicSchema>;

export type DrillDifficulty = Drill["difficulty"];

export type DrillSummary = Pick<Drill, "id" | "title" | "prompt" | "difficulty" | "topic" | "step" | "tags">;

export interface DrillPath {
  step: number;
  total: number;
  previous: DrillSummary | undefined;
  next: DrillSummary | undefined;
}
