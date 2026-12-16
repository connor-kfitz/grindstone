import type { DrillTest } from "@/types/drill.types";

export type JsonValue = DrillTest["expected"];

export type DrillLanguageId = "python" | "typescript";

export interface TestOutcome {
  args: JsonValue[];
  expected: JsonValue;
  passed: boolean;
  actual?: JsonValue;
  error?: string;
}

export interface DrillRunResult {
  language: DrillLanguageId;
  passed: boolean;
  outcomes: TestOutcome[];
}
