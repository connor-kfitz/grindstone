import type { DrillPath, DrillSummary, DrillTopic } from "@/types/drill.types";
import type { ActivityDay, DrillFilters, DrillStatus, ProgressData, RunRecord, SuggestedDrill, TopicSummary } from "@/types/progress.types";
import type { DrillLanguageId, DrillRunResult, JsonValue } from "@/types/runner.types";

export function formatCall(functionName: string, args: JsonValue[]) {
  return `${functionName}(${args.map((arg) => JSON.stringify(arg)).join(", ")})`;
}

export function resultSummary({ outcomes }: DrillRunResult) {
  const passed = outcomes.filter((outcome) => outcome.passed).length;
  if (passed === outcomes.length) return `All ${outcomes.length} tests passed`;
  return `${passed} of ${outcomes.length} tests passed`;
}

export function isJsonEqual(left: JsonValue, right: JsonValue): boolean {
  if (left === right) return true;
  if (typeof left !== "object" || typeof right !== "object" || left === null || right === null) return false;

  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false;
    return left.every((item, index) => isJsonEqual(item, right[index] ?? null));
  }

  const leftKeys = Object.keys(left);
  if (leftKeys.length !== Object.keys(right).length) return false;
  return leftKeys.every((key) => key in right && isJsonEqual(left[key] ?? null, right[key] ?? null));
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export const drillTopics: { topic: DrillTopic; label: string }[] = [
  { topic: "loops", label: "Loops" },
  { topic: "conditionals", label: "Conditionals" },
  { topic: "collections", label: "Collections" },
  { topic: "strings", label: "Strings" },
  { topic: "classes", label: "Classes" }
];

export const languageIds: DrillLanguageId[] = ["python", "typescript"];

export const languageLabels: Record<DrillLanguageId, string> = { python: "Python", typescript: "TypeScript" }

export function topicLabel(topic: DrillTopic) {
  return drillTopics.find((entry) => entry.topic === topic)?.label ?? topic;
}

export function inPathOrder<T extends Pick<DrillSummary, "topic" | "step">>(drills: T[]): T[] {
  const topicOrder = drillTopics.map((entry) => entry.topic);
  return [...drills].sort((left, right) => topicOrder.indexOf(left.topic) - topicOrder.indexOf(right.topic) || left.step - right.step);
}

export function drillPath(drills: DrillSummary[], drill: Pick<DrillSummary, "topic" | "step">): DrillPath {
  const path = inPathOrder(drills.filter((candidate) => candidate.topic === drill.topic));
  const index = path.findIndex((candidate) => candidate.step === drill.step);
  return { step: drill.step, total: path.length, previous: path[index - 1], next: path[index + 1] }
}

export function emptyProgress(): ProgressData {
  return { version: 1, drills: {}, days: {}, last: null }
}

export function dateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function withRun(progress: ProgressData, run: RunRecord): ProgressData {
  const drill = progress.drills[run.drillId] ?? {}
  const previous = drill[run.language];
  const day = dateKey(run.at);
  return {
    ...progress,
    drills: {
      ...progress.drills,
      [run.drillId]: {
        ...drill,
        [run.language]: {
          attempts: (previous?.attempts ?? 0) + 1,
          passed: Boolean(previous?.passed) || run.passed,
          lastRunAt: run.at.toISOString()
        }
      }
    },
    days: { ...progress.days, [day]: (progress.days[day] ?? 0) + 1 },
    last: { drillId: run.drillId, language: run.language }
  }
}

export function drillStatus(progress: ProgressData, drillId: string): DrillStatus {
  const drill = progress.drills[drillId];
  return { python: Boolean(drill?.python?.passed), typescript: Boolean(drill?.typescript?.passed) }
}

export function isFullySolved(status: DrillStatus) {
  return status.python && status.typescript;
}

export function currentStreak(days: ProgressData["days"], today: Date) {
  let cursor = (days[dateKey(today)] ?? 0) > 0 ? today : addDays(today, -1);
  let streak = 0;
  while ((days[dateKey(cursor)] ?? 0) > 0) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function activityWeeks(days: ProgressData["days"], today: Date, weeks: number): ActivityDay[][] {
  const start = addDays(today, -(today.getDay() + (weeks - 1) * 7));
  const todayKey = dateKey(today);
  return Array.from({ length: weeks }, (_, week) => Array.from({ length: 7 }, (_, weekday) => {
    const date = dateKey(addDays(start, week * 7 + weekday));
    return { date, count: days[date] ?? 0, future: date > todayKey }
  }));
}

export function topicSummaries(drills: DrillSummary[], progress: ProgressData): TopicSummary[] {
  return drillTopics.map(({ topic, label }) => {
    const statuses = drills.filter((drill) => drill.topic === topic).map((drill) => drillStatus(progress, drill.id));
    return {
      topic,
      label,
      total: statuses.length,
      solved: statuses.filter(isFullySolved).length,
      python: statuses.filter((status) => status.python).length,
      typescript: statuses.filter((status) => status.typescript).length
    }
  });
}

function firstUnsolvedLanguage(status: DrillStatus) {
  return languageIds.find((language) => !status[language]);
}

export function suggestDrill(drills: DrillSummary[], progress: ProgressData): SuggestedDrill | null {
  const last = progress.last;
  const lastDrill = last ? drills.find((drill) => drill.id === last.drillId) : undefined;
  if (last && lastDrill) {
    const status = drillStatus(progress, lastDrill.id);
    const language = status[last.language] ? firstUnsolvedLanguage(status) : last.language;
    if (language) return { kind: "continue", drill: lastDrill, language }
  }

  for (const drill of inPathOrder(drills)) {
    const language = firstUnsolvedLanguage(drillStatus(progress, drill.id));
    if (language) return { kind: last ? "next" : "start", drill, language }
  }
  return null;
}

export function filterDrills(drills: DrillSummary[], progress: ProgressData, filters: DrillFilters) {
  return drills.filter((drill) => {
    if (filters.topic && drill.topic !== filters.topic) return false;
    if (filters.difficulty !== "any" && drill.difficulty !== filters.difficulty) return false;
    if (filters.status === "all") return true;
    return isFullySolved(drillStatus(progress, drill.id)) === (filters.status === "solved");
  });
}
