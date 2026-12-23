import type { Drill, DrillFile, DrillParameters, DrillPath, DrillSummary, DrillTopic, DrillVariation } from "@/types/drill.types";
import type { LeveledProblem, LeveledTest, LevelOutcomes, Problem, ProblemFiles, ProblemMethod, ProblemSummary, SourceFiles } from "@/types/problem.types";
import type { ActivityDay, DrillFilters, DrillStatus, FlashRecord, ProblemLevelState, ProblemRunRecord, ProgressData, ReviewState, RunRecord, ScheduledReview, SolvedCounts, SuggestedDrill, TopicSummary } from "@/types/progress.types";
import type { DrillLanguageId, JsonValue, LanguageInfo, RunError, RunResult } from "@/types/runner.types";

function pythonString(text: string) {
  const quote = text.includes("'") && !text.includes("\"") ? "\"" : "'";
  const escaped = text.replaceAll("\\", "\\\\").replaceAll("\n", "\\n").replaceAll("\t", "\\t").replaceAll(quote, `\\${quote}`);
  return `${quote}${escaped}${quote}`;
}

function pythonRepr(value: JsonValue): string {
  if (value === null) return "None";
  if (typeof value === "boolean") return value ? "True" : "False";
  if (typeof value === "number") return String(value);
  if (typeof value === "string") return pythonString(value);
  if (Array.isArray(value)) return `[${value.map(pythonRepr).join(", ")}]`;
  return `{${Object.entries(value).map(([key, item]) => `${pythonString(key)}: ${pythonRepr(item ?? null)}`).join(", ")}}`;
}

function typescriptLiteral(value: JsonValue): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(typescriptLiteral).join(", ")}]`;
  const entries = Object.entries(value);
  if (entries.length === 0) return "{}";
  const fields = entries.map(([key, item]) => `${/^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key)}: ${typescriptLiteral(item ?? null)}`);
  return `{ ${fields.join(", ")} }`;
}

export function formatValue(value: JsonValue, language: DrillLanguageId) {
  return language === "python" ? pythonRepr(value) : typescriptLiteral(value);
}

export function formatCall(functionName: string, args: JsonValue[], language: DrillLanguageId) {
  return `${functionName}(${args.map((arg) => formatValue(arg, language)).join(", ")})`;
}

export function pythonErrorSummary(traceback: string, filename: string): RunError {
  const { message, line } = pythonErrorIn(traceback, [filename]);
  return { message, line }
}

export function pythonErrorIn(traceback: string, filenames: string[]): RunError {
  const lines = traceback.trimEnd().split("\n");
  const last = lines.findLast((line) => line.trim() !== "" && !/^\s/.test(line) && !line.startsWith("Traceback")) ?? traceback;
  const frames = lines.flatMap((line) => {
    const match = /^\s*File "(?:[^"]*\/)?([^"/]+)", line (\d+)/.exec(line);
    return match?.[1] && match[2] && filenames.includes(match[1]) ? [{ file: match[1], line: Number.parseInt(match[2], 10) }] : [];
  });
  const frame = frames.at(-1);
  if (!frame) return { message: last.trim(), line: null }
  return { message: last.trim(), line: frame.line, file: frame.file }
}

export function isSyntaxError(error: RunError | undefined) {
  return Boolean(error && /^(SyntaxError|IndentationError|TabError)\b/.test(error.message));
}

export function clipOutput(output: string, limit = 2000) {
  const trimmed = output.replace(/\n+$/, "");
  return trimmed.length > limit ? `${trimmed.slice(0, limit)}\n… output cut off after ${limit} characters` : trimmed;
}

export function resultSummary({ outcomes, loadError }: RunResult) {
  if (loadError) return "No tests ran: your code has an error.";
  const passed = outcomes.filter((outcome: { passed: boolean }) => outcome.passed).length;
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

export function formatLogged(values: unknown[]) {
  return values.map((value) => (typeof value === "string" ? value : JSON.stringify(value) ?? String(value))).join(" ");
}

export function pythonName(name: string) {
  return name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

export function methodNameIn(name: string, language: DrillLanguageId) {
  return language === "python" ? pythonName(name) : name;
}

export function testsUpTo(problem: Pick<Problem, "levels">, level: number): LeveledTest[] {
  return problem.levels.slice(0, level).flatMap((entry, index) => entry.tests.map((test) => ({ ...test, level: index + 1 })));
}

export function problemFiles(problem: Pick<Problem, "languages">, language: DrillLanguageId): ProblemFiles {
  const source = problem.languages[language];
  if ("files" in source) return { entry: source.entry, files: source.files }
  const name = `solution.${languageInfo[language].fileExtension}`;
  return { entry: name, files: [{ name, starter: source.starter, solution: source.solution }] }
}

export function sourceFiles(files: ProblemFiles, kind: "starter" | "solution"): SourceFiles {
  return Object.fromEntries(files.files.map((file) => [file.name, file[kind]]));
}

export function entrySource(problem: Pick<Problem, "languages">, language: DrillLanguageId, kind: "starter" | "solution") {
  const files = problemFiles(problem, language);
  return sourceFiles(files, kind)[files.entry] ?? "";
}

export function errorLocation(error: RunError) {
  if (error.line === null) return error.file ?? null;
  return error.file ? `${error.file}, line ${error.line}` : `Line ${error.line}`;
}

export function methodSignature(method: Pick<ProblemMethod, "name" | "params">, language: DrillLanguageId) {
  return `${methodNameIn(method.name, language)}(${method.params.map((param) => methodNameIn(param, language)).join(", ")})`;
}

export function outcomesByLevel<Outcome extends { level: number; passed: boolean }>(outcomes: Outcome[]): LevelOutcomes<Outcome>[] {
  const levels = [...new Set(outcomes.map((outcome) => outcome.level))].sort((left, right) => left - right);
  return levels.map((level) => {
    const inLevel = outcomes.filter((outcome) => outcome.level === level);
    return { level, outcomes: inLevel, passed: inLevel.filter((outcome) => outcome.passed).length }
  });
}

export function problemLevelState(progress: ProgressData, problem: LeveledProblem, language: DrillLanguageId): ProblemLevelState {
  const total = problem.levels.length;
  const passed = Math.min(progress.problems[problem.id]?.[language]?.level ?? 0, total);
  return { passed, current: Math.min(passed + 1, total), total, solved: passed === total }
}

export function problemStatus(progress: ProgressData, problem: LeveledProblem): DrillStatus {
  return byLanguage((language) => problemLevelState(progress, problem, language).solved);
}

export function problemSummary({ id, title, summary, difficulty, tags, levels }: Problem): ProblemSummary {
  return { id, title, summary, difficulty, tags, levels: levels.map((level) => ({ title: level.title })) }
}

export function problemProgressLabel(levels: ProblemLevelState) {
  if (levels.solved) return "Solved";
  return levels.passed === 0 ? "Not started" : `Level ${levels.current} of ${levels.total}`;
}

export function withProblemRun(progress: ProgressData, run: ProblemRunRecord): ProgressData {
  const problem = progress.problems[run.problemId] ?? {}
  const previous = problem[run.language];
  const day = dateKey(run.at);
  return {
    ...progress,
    problems: {
      ...progress.problems,
      [run.problemId]: {
        ...problem,
        [run.language]: {
          attempts: (previous?.attempts ?? 0) + 1,
          level: Math.max(previous?.level ?? 0, run.passed ? run.level : 0),
          lastRunAt: run.at.toISOString()
        }
      }
    },
    days: run.counted ? { ...progress.days, [day]: (progress.days[day] ?? 0) + 1 } : progress.days
  }
}

export const drillTopics: { topic: DrillTopic; label: string }[] = [
  { topic: "loops", label: "Loops" },
  { topic: "conditionals", label: "Conditionals" },
  { topic: "collections", label: "Collections" },
  { topic: "strings", label: "Strings" },
  { topic: "classes", label: "Classes" }
];

export const languageInfo: Record<DrillLanguageId, LanguageInfo> = {
  python: { label: "Python", shortLabel: "Py", fileExtension: "py" },
  typescript: { label: "TypeScript", shortLabel: "TS", fileExtension: "ts" }
}

export const languageIds = Object.keys(languageInfo) as DrillLanguageId[];

export const everyLanguagePhrase = languageIds.length === 2 ? "both languages" : "every language";

export function languageLabel(language: DrillLanguageId) {
  return languageInfo[language].label;
}

export function parseLanguage(value: string | null | undefined) {
  return languageIds.find((language) => language === value);
}

function byLanguage<T>(pick: (language: DrillLanguageId) => T) {
  return Object.fromEntries(languageIds.map((language) => [language, pick(language)])) as Record<DrillLanguageId, T>;
}

export function templateParts(text: string, parameters: DrillParameters) {
  return text.split(/\{\{(\w+)\}\}/).map((part, index) => (index % 2 === 0 ? part : String(parameters[part] ?? `{{${part}}}`)));
}

function renderVariation(file: DrillFile, variation: string, parameters: DrillParameters, expected?: JsonValue[]): DrillVariation {
  const fill = (text: string) => templateParts(text, parameters).join("");
  return {
    variation,
    prompt: fill(file.prompt),
    promptParts: templateParts(file.prompt, parameters),
    languages: byLanguage((language) => {
      const { functionName, starter, solution, check } = file.languages[language];
      return { functionName: fill(functionName), starter: fill(starter), solution: fill(solution), ...(check ? { check: fill(check) } : {}) }
    }),
    tests: file.tests.map((test, index) => ({
      ...test,
      expected: expected ? expected[index] ?? null : test.expected,
      ...(test.label ? { label: fill(test.label) } : {})
    }))
  }
}

export function expandDrill(file: DrillFile): Drill {
  const { parameters = {}, variations = [], ...drill } = file;
  const original = renderVariation(file, "", parameters);
  const others = variations.map((entry) => renderVariation(file, Object.keys(parameters).map((name) => entry.parameters[name]).join(","), entry.parameters, entry.expected));
  return { ...drill, ...original, variations: others.length > 0 ? [original, ...others] : [] }
}

export function withVariation(drill: Drill, variation: string): Drill {
  return { ...drill, ...(drill.variations.find((entry) => entry.variation === variation) ?? drill.variations[0]) }
}

export function variationNumber(drill: Pick<Drill, "variation" | "variations">) {
  return drill.variations.findIndex((entry) => entry.variation === drill.variation) + 1;
}

export function nextVariation(drill: Pick<Drill, "variation" | "variations">) {
  return drill.variations[variationNumber(drill) % drill.variations.length]?.variation ?? drill.variation;
}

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
  return { version: 1, drills: {}, problems: {}, reviews: {}, days: {}, last: null }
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

function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

export function relativeDay(date: string, today: Date) {
  const days = daysBetween(dateKey(today), date);
  if (days <= 0) return "today";
  return days === 1 ? "tomorrow" : `in ${days} days`;
}

export const reviewIntervals = [1, 3, 7, 14, 30];

export function isReviewDue(review: Pick<ReviewState, "due"> | undefined, today: Date) {
  return Boolean(review?.due && review.due <= dateKey(today));
}

export function nextReview(review: ReviewState | undefined, passed: boolean, at: Date): ReviewState | undefined {
  if (passed && !isReviewDue(review, at)) return review;
  const step = passed && review ? review.step + 1 : 0;
  const interval = reviewIntervals[step];
  return { step, due: interval === undefined ? null : dateKey(addDays(at, interval)), reviewedOn: dateKey(at) }
}

export function scheduledReviews(drills: DrillSummary[], progress: ProgressData): ScheduledReview[] {
  return inPathOrder(drills)
    .flatMap((drill) => languageIds.flatMap((language) => {
      const due = progress.reviews[drill.id]?.[language]?.due;
      return due ? [{ drill, language, due }] : [];
    }))
    .sort((left, right) => left.due.localeCompare(right.due));
}

export function reviewNote(review: ReviewState | undefined, passed: boolean, today: Date) {
  if (!review || isReviewDue(review, today)) return null;
  const changedToday = review.reviewedOn === dateKey(today);
  if (!review.due) return passed && changedToday ? "Review passed. That was the last one for this drill." : null;
  const when = relativeDay(review.due, today);
  if (changedToday && passed && review.step > 0) return `Review passed. This drill comes back ${when}.`;
  if (changedToday && !passed && review.step === 0) return `Missed. This drill comes back for review ${when}.`;
  return `This drill comes back for review ${when}.`;
}

function withReview(progress: ProgressData, { drillId, language, passed, at }: Omit<RunRecord, "counted">): ProgressData {
  const review = nextReview(progress.reviews[drillId]?.[language], passed, at);
  return review ? { ...progress, reviews: { ...progress.reviews, [drillId]: { ...progress.reviews[drillId], [language]: review } } } : progress;
}

export function withRun(progress: ProgressData, run: RunRecord): ProgressData {
  const drill = progress.drills[run.drillId] ?? {}
  const previous = drill[run.language];
  const day = dateKey(run.at);
  return {
    ...(run.counted ? withReview(progress, run) : progress),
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
    days: run.counted ? { ...progress.days, [day]: (progress.days[day] ?? 0) + 1 } : progress.days,
    last: { drillId: run.drillId, language: run.language }
  }
}

export const flashSessionSize = 5;

export const flashSeconds = 60;

export function flashDrills<T extends DrillSummary>(drills: T[], progress: ProgressData, language: DrillLanguageId, today: Date): T[] {
  const ordered = inPathOrder(drills);
  const review = (drill: T) => progress.reviews[drill.id]?.[language];
  const lastRun = (drill: T) => progress.drills[drill.id]?.[language]?.lastRunAt ?? "";
  const due = ordered.filter((drill) => isReviewDue(review(drill), today)).sort((left, right) => (review(left)?.due ?? "").localeCompare(review(right)?.due ?? ""));
  const others = ordered.filter((drill) => !due.includes(drill));
  const solved = others.filter((drill) => drillStatus(progress, drill.id)[language]).sort((left, right) => lastRun(left).localeCompare(lastRun(right)));
  const unsolved = others.filter((drill) => !solved.includes(drill));
  return [...due, ...solved, ...unsolved].slice(0, flashSessionSize);
}

export function withOtherVariation(drill: Drill, shown: string, random: number): Drill {
  const current = withVariation(drill, shown).variation;
  const others = drill.variations.filter((entry) => entry.variation !== current);
  return withVariation(drill, others[Math.floor(random * others.length)]?.variation ?? current);
}

export function withFlashResult(progress: ProgressData, { attempted, ...run }: FlashRecord): ProgressData {
  return attempted ? { ...withRun(progress, { ...run, counted: true }), last: progress.last } : withReview(progress, run);
}

export function clockTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function drillStatus(progress: ProgressData, drillId: string): DrillStatus {
  const drill = progress.drills[drillId];
  return byLanguage((language) => Boolean(drill?.[language]?.passed));
}

export function isFullySolved(status: DrillStatus) {
  return languageIds.every((language) => status[language]);
}

export function isStarted(status: DrillStatus) {
  return languageIds.some((language) => status[language]);
}

export function solvedCounts(statuses: DrillStatus[]): SolvedCounts {
  return {
    all: statuses.filter(isFullySolved).length,
    byLanguage: byLanguage((language) => statuses.filter((status) => status[language]).length)
  }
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
    const counts = solvedCounts(statuses);
    return { topic, label, total: statuses.length, solved: counts.all, byLanguage: counts.byLanguage }
  });
}

export function firstUnsolvedLanguage(status: DrillStatus, except?: DrillLanguageId) {
  return languageIds.find((language) => language !== except && !status[language]);
}

export function suggestDrill(drills: DrillSummary[], progress: ProgressData): SuggestedDrill | null {
  const last = progress.last;
  const lastDrill = last ? drills.find((drill) => drill.id === last.drillId) : undefined;
  if (last && lastDrill) {
    const status = drillStatus(progress, lastDrill.id);
    const language = status[last.language] ? firstUnsolvedLanguage(status) : last.language;
    if (language) return { kind: "continue", drill: lastDrill, language }
    const laterSteps = inPathOrder(drills).filter((drill) => drill.topic === lastDrill.topic && drill.step > lastDrill.step);
    for (const drill of laterSteps) {
      const nextLanguage = firstUnsolvedLanguage(drillStatus(progress, drill.id));
      if (nextLanguage) return { kind: "next", drill, language: nextLanguage }
    }
  }

  for (const drill of inPathOrder(drills)) {
    const language = firstUnsolvedLanguage(drillStatus(progress, drill.id));
    if (language) return { kind: last ? "next" : "start", drill, language }
  }
  return null;
}

export const defaultFilters: DrillFilters = { topic: null, difficulty: "any", status: "all" }

export function filtersFromParams(params: Pick<URLSearchParams, "get">): DrillFilters {
  const topic = drillTopics.find((entry) => entry.topic === params.get("topic"))?.topic ?? null;
  const difficulty = (["easy", "medium", "hard"] as const).find((value) => value === params.get("difficulty")) ?? "any";
  const status = (["unsolved", "solved"] as const).find((value) => value === params.get("status")) ?? "all";
  return { topic, difficulty, status }
}

export function filtersToQuery(filters: DrillFilters) {
  const entries = [
    ["topic", filters.topic],
    ["difficulty", filters.difficulty === "any" ? null : filters.difficulty],
    ["status", filters.status === "all" ? null : filters.status]
  ].filter((entry): entry is [string, string] => entry[1] !== null);
  return entries.length === 0 ? "" : `?${new URLSearchParams(entries).toString()}`;
}

export function isFiltered(filters: DrillFilters) {
  return filters.topic !== null || filters.difficulty !== "any" || filters.status !== "all";
}

export function drillBadges(drill: Pick<DrillSummary, "difficulty" | "topic" | "tags">) {
  const tags = drill.tags.filter((tag) => tag !== drill.topic);
  return drill.difficulty === "easy" ? tags : [difficultyLabel(drill.difficulty), ...tags];
}

export function difficultyLabel(difficulty: DrillSummary["difficulty"]) {
  return `${difficulty.charAt(0).toUpperCase()}${difficulty.slice(1)}`;
}

export function nextStepIn(drills: DrillSummary[], progress: ProgressData) {
  return drills.find((drill) => !isFullySolved(drillStatus(progress, drill.id)))?.id ?? null;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function filterDrills(drills: DrillSummary[], progress: ProgressData, filters: DrillFilters) {
  return drills.filter((drill) => {
    if (filters.topic && drill.topic !== filters.topic) return false;
    if (filters.difficulty !== "any" && drill.difficulty !== filters.difficulty) return false;
    if (filters.status === "all") return true;
    return isFullySolved(drillStatus(progress, drill.id)) === (filters.status === "solved");
  });
}

export function pixelArtLayers(rows: string[], palette: Record<string, string>) {
  const layers = new Map<string, string>();
  rows.forEach((row, y) => {
    for (const run of row.matchAll(/([^.])\1*/g)) {
      const fill = palette[run[1] ?? ""];
      if (!fill) throw new Error(`No color for "${run[1]}" in row ${y}`);
      layers.set(fill, `${layers.get(fill) ?? ""}M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`);
    }
  });
  return [...layers].map(([fill, d]) => ({ fill, d }));
}

export function pixelArtSvg(rows: string[], palette: Record<string, string>) {
  const paths = pixelArtLayers(rows, palette).map(({ fill, d }) => `<path fill="${fill}" d="${d}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rows[0]?.length ?? 0} ${rows.length}" shape-rendering="crispEdges">${paths}</svg>\n`;
}

export function pixelArtRgba(rows: string[], palette: Record<string, string>, { size, scale, background }: { size: number; scale: number; background?: string }) {
  const pixels = new Uint8Array(size * size * 4);
  const offset = Math.floor((size - (rows[0]?.length ?? 0) * scale) / 2);
  const rgb = (hex: string) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  if (background) {
    const [red = 0, green = 0, blue = 0] = rgb(background);
    for (let index = 0; index < size * size; index++) pixels.set([red, green, blue, 255], index * 4);
  }
  rows.forEach((row, y) => [...row].forEach((key, x) => {
    const fill = palette[key];
    if (!fill) return;
    const [red = 0, green = 0, blue = 0] = rgb(fill);
    for (let dy = 0; dy < scale; dy++) {
      for (let dx = 0; dx < scale; dx++) pixels.set([red, green, blue, 255], ((offset + y * scale + dy) * size + offset + x * scale + dx) * 4);
    }
  }));
  return pixels;
}
