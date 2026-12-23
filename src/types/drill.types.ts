import type { z } from "zod";

import type { drillSchema, drillTestSchema, drillTopicSchema, languageSchema } from "@/lib/drills";

export type DrillFile = z.infer<typeof drillSchema>;

export type DrillParameters = Record<string, string | number>;

export interface DrillVariation {
  variation: string;
  prompt: string;
  promptParts: string[];
  languages: DrillFile["languages"];
  tests: DrillTest[];
}

export interface Drill extends Omit<DrillFile, "parameters" | "variations" | "prompt" | "languages" | "tests">, DrillVariation {
  variations: DrillVariation[];
}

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
