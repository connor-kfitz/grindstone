import { z } from "zod";

import { emptyProgress, withFlashResult, withProblemRun, withRun } from "@/lib/helpers";
import type { FlashRecord, ProblemRunRecord, ProgressData, RunRecord } from "@/types/progress.types";

export const progressStorageKey = "grindstone:progress";

const changeEvent = "grindstone:progress-change";

const languageIdSchema = z.enum(["python", "typescript"]);

export const reviewSchema = z.object({
  step: z.number().int().nonnegative(),
  due: z.string().nullable(),
  reviewedOn: z.string()
});

export const progressSchema = z.object({
  version: z.literal(1),
  drills: z.record(z.string(), z.partialRecord(languageIdSchema, z.object({
    attempts: z.number().int().nonnegative(),
    passed: z.boolean(),
    lastRunAt: z.string()
  }))),
  problems: z.record(z.string(), z.partialRecord(languageIdSchema, z.object({
    attempts: z.number().int().nonnegative(),
    level: z.number().int().nonnegative(),
    lastRunAt: z.string()
  }))).default({}),
  reviews: z.record(z.string(), z.partialRecord(languageIdSchema, reviewSchema)).default({}),
  days: z.record(z.string(), z.number().int().nonnegative()),
  last: z.object({ drillId: z.string(), language: languageIdSchema }).nullable()
});

export function parseProgress(raw: string | null): ProgressData {
  if (!raw) return emptyProgress();
  try {
    const result = progressSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

let cachedRaw: string | null = null;
let cachedProgress: ProgressData = emptyProgress();

export const serverProgress: ProgressData = emptyProgress();

export function readProgress(): ProgressData {
  const raw = window.localStorage.getItem(progressStorageKey);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedProgress = parseProgress(raw);
  }
  return cachedProgress;
}

function saveProgress(next: (progress: ProgressData) => ProgressData) {
  try {
    window.localStorage.setItem(progressStorageKey, JSON.stringify(next(readProgress())));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(changeEvent));
}

export function recordRun(run: RunRecord) {
  saveProgress((progress) => withRun(progress, run));
}

export function recordFlashResult(run: FlashRecord) {
  saveProgress((progress) => withFlashResult(progress, run));
}

export function recordProblemRun(run: ProblemRunRecord) {
  saveProgress((progress) => withProblemRun(progress, run));
}

export function subscribeToProgress(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === progressStorageKey) onChange();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(changeEvent, onChange);
  }
}
