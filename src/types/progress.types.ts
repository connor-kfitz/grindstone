import type { z } from "zod";

import type { progressSchema, reviewSchema } from "@/lib/progress";
import type { Drill, DrillDifficulty, DrillSummary, DrillTopic } from "@/types/drill.types";
import type { DrillLanguageId } from "@/types/runner.types";

export type ProgressData = z.infer<typeof progressSchema>;

export type ReviewState = z.infer<typeof reviewSchema>;

export interface ScheduledReview {
  drill: DrillSummary;
  language: DrillLanguageId;
  due: string;
}

export interface RunRecord {
  drillId: string;
  language: DrillLanguageId;
  passed: boolean;
  counted: boolean;
  at: Date;
}

export interface FlashRecord extends Omit<RunRecord, "counted"> {
  attempted: boolean;
}

export interface FlashResult {
  passed: boolean;
  seconds: number;
}

export interface FlashSessionState {
  language: DrillLanguageId;
  drills: Drill[];
  results: FlashResult[];
}

export interface DraftUndo {
  language: DrillLanguageId;
  shownIn: string;
  variation: string;
  code: string | null;
}

export interface ProblemRunRecord {
  problemId: string;
  language: DrillLanguageId;
  level: number;
  passed: boolean;
  counted: boolean;
  at: Date;
}

export interface ProblemLevelState {
  passed: number;
  current: number;
  total: number;
  solved: boolean;
}

export type DrillStatus = Record<DrillLanguageId, boolean>;

export interface TopicSummary {
  topic: DrillTopic;
  label: string;
  total: number;
  solved: number;
  byLanguage: Record<DrillLanguageId, number>;
}

export interface SolvedCounts {
  all: number;
  byLanguage: Record<DrillLanguageId, number>;
}

export interface ActivityDay {
  date: string;
  count: number;
  future: boolean;
}

export interface SuggestedDrill {
  kind: "start" | "continue" | "next";
  drill: DrillSummary;
  language: DrillLanguageId;
}

export type StatusFilter = "all" | "unsolved" | "solved";

export type DifficultyFilter = "any" | DrillDifficulty;

export interface DrillFilters {
  topic: DrillTopic | null;
  difficulty: DifficultyFilter;
  status: StatusFilter;
}
