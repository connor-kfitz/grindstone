import type { z } from "zod";

import type { problemFileSchema, problemLevelSchema, problemMethodSchema, problemSchema, problemStepSchema, problemTestSchema } from "@/lib/problems";
import type { DrillLanguageId, JsonValue, RunError } from "@/types/runner.types";

export type Problem = z.infer<typeof problemSchema>;

export type ProblemLevel = z.infer<typeof problemLevelSchema>;

export type ProblemMethod = z.infer<typeof problemMethodSchema>;

export type ProblemTest = z.infer<typeof problemTestSchema>;

export type ProblemStep = z.infer<typeof problemStepSchema>;

export type ProblemFile = z.infer<typeof problemFileSchema>;

export interface ProblemFiles {
  entry: string;
  files: ProblemFile[];
}

export type SourceFiles = Record<string, string>;

export interface DraftFile {
  name: string;
  draftId: string;
  starter: string;
}

export type ProblemSummary = Pick<Problem, "id" | "title" | "summary" | "difficulty" | "tags"> & { levels: Pick<ProblemLevel, "title">[] }

export interface LeveledProblem {
  id: string;
  levels: readonly unknown[];
}

export type CallStep = (call: string, args: JsonValue[]) => JsonValue;

export interface LeveledTest extends ProblemTest {
  level: number;
}

export type StepStatus = "pass" | "fail" | "not-run";

export interface StepOutcome {
  call: string;
  args: JsonValue[];
  expected: JsonValue;
  status: StepStatus;
  actual?: JsonValue;
  error?: RunError;
}

export interface ProblemTestOutcome {
  level: number;
  label: string;
  passed: boolean;
  steps: StepOutcome[];
  error?: RunError;
  output?: string;
}

export interface ProblemRunResult {
  language: DrillLanguageId;
  level: number;
  passed: boolean;
  outcomes: ProblemTestOutcome[];
  loadError?: RunError;
}

export interface LevelOutcomes<Outcome = ProblemTestOutcome> {
  level: number;
  outcomes: Outcome[];
  passed: number;
}
