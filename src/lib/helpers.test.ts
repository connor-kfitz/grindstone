import { describe, expect, it } from "vitest";

import {
  activityWeeks,
  currentStreak,
  dateKey,
  drillBadges,
  drillPath,
  drillStatus,
  emptyProgress,
  errorMessage,
  filterDrills,
  filtersFromParams,
  filtersToQuery,
  firstUnsolvedLanguage,
  formatCall,
  formatValue,
  inPathOrder,
  isJsonEqual,
  isReviewDue,
  isStarted,
  isSyntaxError,
  languageIds,
  languageInfo,
  nextReview,
  parseLanguage,
  pixelArtLayers,
  pixelArtRgba,
  pixelArtSvg,
  pythonErrorSummary,
  relativeDay,
  resultSummary,
  reviewIntervals,
  reviewNote,
  scheduledReviews,
  solvedCounts,
  suggestDrill,
  templateParts,
  topicSummaries,
  withRun
} from "@/lib/helpers";
import type { DrillSummary } from "@/types/drill.types";
import type { ProgressData } from "@/types/progress.types";

describe("formatCall", () => {
  it("renders a call with arguments in the drill's language", () => {
    expect(formatCall("sumRange", [0, 5, 1], "typescript")).toBe("sumRange(0, 5, 1)");
    expect(formatCall("join", [["a", "b"], "-"], "typescript")).toBe("join([\"a\", \"b\"], \"-\")");
    expect(formatCall("join", [["a", "b"], "-"], "python")).toBe("join(['a', 'b'], '-')");
    expect(formatCall("noArgs", [], "python")).toBe("noArgs()");
  });
});

describe("formatValue", () => {
  it("writes Python values the way Python prints them", () => {
    expect(formatValue(null, "python")).toBe("None");
    expect(formatValue([true, false], "python")).toBe("[True, False]");
    expect(formatValue({ a: 1, "it's": "x" }, "python")).toBe("{'a': 1, \"it's\": 'x'}");
    expect(formatValue("line\nbreak", "python")).toBe("'line\\nbreak'");
  });

  it("writes TypeScript values as literals", () => {
    expect(formatValue(null, "typescript")).toBe("null");
    expect(formatValue({ name: "Rex", "two words": 2 }, "typescript")).toBe("{ name: \"Rex\", \"two words\": 2 }");
    expect(formatValue({}, "typescript")).toBe("{}");
  });
});

describe("pythonErrorSummary", () => {
  const traceback = [
    "Traceback (most recent call last):",
    "  File \"/lib/python314.zip/_pyodide/_base.py\", line 528, in eval_code",
    "    .run(globals, locals)",
    "  File \"<grindstone>\", line 3, in __grindstone_call",
    "  File \"solution.py\", line 2, in count_up",
    "    return 1 / 0",
    "           ~~^~~",
    "ZeroDivisionError: division by zero",
    ""
  ].join("\n");

  it("keeps the final error and the user's line", () => {
    expect(pythonErrorSummary(traceback, "solution.py")).toEqual({ message: "ZeroDivisionError: division by zero", line: 2 });
  });

  it("has no line when the user's file is not in the traceback", () => {
    expect(pythonErrorSummary("NameError: name 'Dog' is not defined", "solution.py")).toEqual({ message: "NameError: name 'Dog' is not defined", line: null });
  });

  it("recognises syntax errors", () => {
    expect(isSyntaxError({ message: "SyntaxError: '(' was never closed", line: 3 })).toBe(true);
    expect(isSyntaxError({ message: "IndentationError: expected an indented block", line: 2 })).toBe(true);
    expect(isSyntaxError({ message: "TypeError: nope", line: 2 })).toBe(false);
    expect(isSyntaxError(undefined)).toBe(false);
  });
});

describe("resultSummary", () => {
  const outcome = (passed: boolean) => ({ args: [], expected: 1, passed });

  it("counts passing tests", () => {
    expect(resultSummary({ language: "python", passed: true, outcomes: [outcome(true), outcome(true)] })).toBe("All 2 tests passed");
    expect(resultSummary({ language: "python", passed: false, outcomes: [outcome(true), outcome(false), outcome(false)] })).toBe("1 of 3 tests passed");
  });

  it("says no tests ran when the code failed to load", () => {
    expect(resultSummary({ language: "python", passed: false, outcomes: [outcome(false)], loadError: { message: "SyntaxError: x", line: 1 } })).toBe("No tests ran: your code has an error.");
  });
});

describe("isJsonEqual", () => {
  it.each([
    [1, 1],
    ["a", "a"],
    [null, null],
    [[1, [2, 3]], [1, [2, 3]]],
    [{ a: 1, b: [true] }, { b: [true], a: 1 }]
  ])("treats %j and %j as equal", (left, right) => {
    expect(isJsonEqual(left, right)).toBe(true);
  });

  it.each([
    [1, "1"],
    [null, 0],
    [[1, 2], [2, 1]],
    [[1], [1, 2]],
    [{ a: 1 }, { a: 1, b: 2 }],
    [{ a: null }, { b: null }],
    [[], {}]
  ])("treats %j and %j as different", (left, right) => {
    expect(isJsonEqual(left, right)).toBe(false);
  });
});

describe("errorMessage", () => {
  it("reads Error messages and stringifies anything else", () => {
    expect(errorMessage(new Error("boom"))).toBe("boom");
    expect(errorMessage("plain")).toBe("plain");
  });
});

const day = (iso: string) => new Date(`${iso}T12:00:00`);

const drills: DrillSummary[] = [
  { id: "loop-a", title: "Loop A", prompt: "", difficulty: "easy", topic: "loops", step: 1, tags: ["loops"] },
  { id: "loop-b", title: "Loop B", prompt: "", difficulty: "medium", topic: "loops", step: 2, tags: ["loops"] },
  { id: "string-a", title: "String A", prompt: "", difficulty: "easy", topic: "strings", step: 1, tags: ["strings"] }
];

describe("inPathOrder", () => {
  it("sorts by topic order, then by step", () => {
    const shuffled = [drills[2], drills[1], drills[0]].flatMap((drill) => (drill ? [drill] : []));
    expect(inPathOrder(shuffled).map((drill) => drill.id)).toEqual(["loop-a", "loop-b", "string-a"]);
  });
});

describe("drillPath", () => {
  it("finds the step count and the neighbours within the topic", () => {
    expect(drillPath(drills, { topic: "loops", step: 1 })).toMatchObject({ step: 1, total: 2, previous: undefined, next: { id: "loop-b" } });
    expect(drillPath(drills, { topic: "loops", step: 2 })).toMatchObject({ step: 2, total: 2, previous: { id: "loop-a" }, next: undefined });
    expect(drillPath(drills, { topic: "strings", step: 1 })).toMatchObject({ total: 1, previous: undefined, next: undefined });
  });
});

function solve(progress: ProgressData, drillId: string, languages: ("python" | "typescript")[], at = day("2026-12-16")) {
  return languages.reduce((next, language) => withRun(next, { drillId, language, passed: true, counted: true, at }), progress);
}

describe("withRun", () => {
  it("counts attempts, keeps a pass once earned, and logs the day", () => {
    const at = day("2026-12-16");
    let progress = withRun(emptyProgress(), { drillId: "loop-a", language: "python", passed: false, counted: true, at });
    progress = withRun(progress, { drillId: "loop-a", language: "python", passed: true, counted: true, at });
    progress = withRun(progress, { drillId: "loop-a", language: "python", passed: false, counted: true, at });
    expect(progress.drills["loop-a"]?.python).toMatchObject({ attempts: 3, passed: true });
    expect(progress.days["2026-12-16"]).toBe(3);
    expect(progress.last).toEqual({ drillId: "loop-a", language: "python" });
    expect(drillStatus(progress, "loop-a")).toEqual({ python: true, typescript: false });
  });

  it("keeps uncounted runs out of the activity log", () => {
    const progress = withRun(emptyProgress(), { drillId: "loop-a", language: "python", passed: false, counted: false, at: day("2026-12-16") });
    expect(progress.drills["loop-a"]?.python?.attempts).toBe(1);
    expect(progress.days).toEqual({});
  });
});

describe("nextReview", () => {
  const missed = nextReview(undefined, false, day("2026-12-30"));

  it("schedules a miss for tomorrow and leaves a first pass alone", () => {
    expect(missed).toEqual({ step: 0, due: "2026-12-31", reviewedOn: "2026-12-30" });
    expect(nextReview(undefined, true, day("2026-12-30"))).toBeUndefined();
  });

  it("climbs the ladder on each due pass, then graduates", () => {
    let review = missed;
    const gaps: number[] = [];
    while (review?.due) {
      const passedOn = day(review.due);
      review = nextReview(review, true, passedOn);
      if (review?.due) gaps.push(Math.round((day(review.due).getTime() - passedOn.getTime()) / 86_400_000));
    }
    expect(gaps).toEqual(reviewIntervals.slice(1));
    expect(review).toMatchObject({ step: reviewIntervals.length, due: null });
    expect(nextReview(review, true, day("2027-06-01"))).toBe(review);
    expect(nextReview(review, false, day("2027-06-01"))).toMatchObject({ step: 0, due: "2027-06-02" });
  });

  it("ignores a pass before the due date and counts a late one from the day it happened", () => {
    expect(nextReview(missed, true, day("2026-12-30"))).toBe(missed);
    expect(nextReview(missed, true, day("2027-01-10"))).toEqual({ step: 1, due: "2027-01-13", reviewedOn: "2027-01-10" });
  });

  it("starts over on a miss, due or not", () => {
    const later = { step: 3, due: "2027-01-20", reviewedOn: "2027-01-06" }
    expect(nextReview(later, false, day("2027-01-08"))).toEqual({ step: 0, due: "2027-01-09", reviewedOn: "2027-01-08" });
  });

  it("uses local calendar days, whatever the time of day", () => {
    expect(nextReview(undefined, false, new Date(2026, 11, 30, 23, 59))?.due).toBe("2026-12-31");
    expect(isReviewDue(missed, new Date(2026, 11, 30, 23, 59))).toBe(false);
    expect(isReviewDue(missed, new Date(2026, 11, 31, 0, 1))).toBe(true);
  });
});

describe("reviews in progress", () => {
  const miss = { drillId: "loop-b", language: "typescript" as const, passed: false, counted: true, at: day("2026-12-16") }

  it("schedules counted misses only, one language at a time", () => {
    expect(withRun(emptyProgress(), { ...miss, counted: false }).reviews).toEqual({});
    expect(withRun(emptyProgress(), { ...miss, passed: true }).reviews).toEqual({});
    const once = withRun(emptyProgress(), miss);
    expect(Object.keys(once.reviews["loop-b"] ?? {})).toEqual(["typescript"]);
    expect(Object.keys(withRun(once, { ...miss, language: "python" }).reviews["loop-b"] ?? {}).sort()).toEqual(["python", "typescript"]);
    expect(withRun(once, { ...miss, passed: true, counted: false, at: day("2026-12-17") }).reviews).toEqual(once.reviews);
  });

  it("lists scheduled drills oldest first and skips drills that no longer exist", () => {
    let progress = withRun(emptyProgress(), { ...miss, drillId: "gone" });
    progress = withRun(progress, miss);
    progress = withRun(progress, { ...miss, drillId: "loop-a", at: day("2026-12-17") });
    expect(scheduledReviews(drills, progress).map(({ drill, language, due }) => [drill.id, language, due])).toEqual([
      ["loop-b", "typescript", "2026-12-17"],
      ["loop-a", "typescript", "2026-12-18"]
    ]);
  });
});

describe("templateParts", () => {
  it("alternates between text and filled-in values", () => {
    expect(templateParts("from {{a}} to {{b}}", { a: 0, b: "ten" })).toEqual(["from ", "0", " to ", "ten", ""]);
  });

  it("leaves braces in code and unknown names alone", () => {
    expect(templateParts("f\"{index}{{mark}} {item}\"", { mark: ")" }).join("")).toBe("f\"{index}) {item}\"");
    expect(templateParts("`${index + {{start}}}`", { start: 1 }).join("")).toBe("`${index + 1}`");
    expect(templateParts("{{other}}", {}).join("")).toBe("{{other}}");
  });
});

describe("relativeDay and reviewNote", () => {
  const today = day("2026-12-30");

  it("names the day relative to today", () => {
    expect(["2026-12-29", "2026-12-30", "2026-12-31", "2027-01-02"].map((date) => relativeDay(date, today))).toEqual(["today", "today", "tomorrow", "in 3 days"]);
  });

  it("says what a run did to the schedule", () => {
    const missed = nextReview(undefined, false, today);
    const advanced = nextReview({ step: 0, due: "2026-12-30", reviewedOn: "2026-12-29" }, true, today);
    expect(reviewNote(undefined, true, today)).toBeNull();
    expect(reviewNote(missed, false, today)).toBe("Missed. This drill comes back for review tomorrow.");
    expect(reviewNote(missed, true, today)).toBe("This drill comes back for review tomorrow.");
    expect(reviewNote(advanced, true, today)).toBe("Review passed. This drill comes back in 3 days.");
    expect(reviewNote({ step: 5, due: null, reviewedOn: "2026-12-30" }, true, today)).toBe("Review passed. That was the last one for this drill.");
    expect(reviewNote({ step: 5, due: null, reviewedOn: "2026-12-01" }, true, today)).toBeNull();
    expect(reviewNote({ step: 1, due: "2026-12-30", reviewedOn: "2026-12-27" }, false, today)).toBeNull();
  });
});

describe("currentStreak", () => {
  const today = day("2026-12-16");

  it("counts back from today, or from yesterday when today has no runs yet", () => {
    expect(currentStreak({ "2026-12-16": 1, "2026-12-15": 2, "2026-12-13": 1 }, today)).toBe(2);
    expect(currentStreak({ "2026-12-15": 1, "2026-12-14": 1 }, today)).toBe(2);
    expect(currentStreak({ "2026-12-14": 1 }, today)).toBe(0);
    expect(currentStreak({}, today)).toBe(0);
  });

  it("crosses month boundaries", () => {
    expect(currentStreak({ "2026-12-01": 1, "2026-11-30": 1 }, day("2026-12-01"))).toBe(2);
  });
});

describe("activityWeeks", () => {
  it("returns Sunday-first weeks ending with the current week", () => {
    const weeks = activityWeeks({ "2026-12-16": 4 }, day("2026-12-16"), 2);
    expect(weeks).toHaveLength(2);
    expect(weeks[0]?.[0]?.date).toBe("2026-12-06");
    expect(weeks[1]?.[3]).toEqual({ date: "2026-12-16", count: 4, future: false });
    expect(weeks[1]?.[6]).toMatchObject({ date: "2026-12-19", future: true });
  });

  it("formats dates in local time", () => {
    expect(dateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("language registry", () => {
  it("lists every language once, in registry order, with its display info", () => {
    expect(languageIds).toEqual(Object.keys(languageInfo));
    expect(languageInfo.typescript).toEqual({ label: "TypeScript", shortLabel: "TS", fileExtension: "ts" });
  });

  it("parses a known language id and rejects anything else", () => {
    expect(parseLanguage("typescript")).toBe("typescript");
    expect(parseLanguage("ruby")).toBeUndefined();
    expect(parseLanguage(null)).toBeUndefined();
  });

  it("finds the next unsolved language, skipping the one in use", () => {
    expect(firstUnsolvedLanguage({ python: true, typescript: false }, "typescript")).toBeUndefined();
    expect(firstUnsolvedLanguage({ python: false, typescript: false }, "python")).toBe("typescript");
    expect(firstUnsolvedLanguage({ python: false, typescript: false })).toBe("python");
  });

  it("counts solved drills per language and across all of them", () => {
    const statuses = [{ python: true, typescript: true }, { python: false, typescript: true }, { python: false, typescript: false }];
    expect(solvedCounts(statuses)).toEqual({ all: 1, byLanguage: { python: 1, typescript: 2 } });
    expect(statuses.map(isStarted)).toEqual([true, true, false]);
  });
});

describe("topicSummaries", () => {
  it("counts solved drills per topic and per language", () => {
    const progress = solve(solve(emptyProgress(), "loop-a", ["python", "typescript"]), "loop-b", ["typescript"]);
    const loops = topicSummaries(drills, progress).find((summary) => summary.topic === "loops");
    expect(loops).toEqual({ topic: "loops", label: "Loops", total: 2, solved: 1, byLanguage: { python: 1, typescript: 2 } });
  });
});

describe("filtersFromParams and filtersToQuery", () => {
  it("round-trips filters through the URL and ignores unknown values", () => {
    const filters = { topic: "loops" as const, difficulty: "medium" as const, status: "unsolved" as const }
    const query = filtersToQuery(filters);
    expect(query).toBe("?topic=loops&difficulty=medium&status=unsolved");
    expect(filtersFromParams(new URLSearchParams(query))).toEqual(filters);
    expect(filtersFromParams(new URLSearchParams("?topic=nope&status=maybe"))).toEqual({ topic: null, difficulty: "any", status: "all" });
    expect(filtersToQuery({ topic: null, difficulty: "any", status: "all" })).toBe("");
  });
});

describe("drillBadges", () => {
  it("drops the tag that repeats the topic and the default difficulty", () => {
    expect(drillBadges({ difficulty: "easy", topic: "loops", tags: ["loops", "range"] })).toEqual(["range"]);
    expect(drillBadges({ difficulty: "medium", topic: "strings", tags: ["strings"] })).toEqual(["Medium"]);
  });
});

describe("suggestDrill", () => {
  it("starts with the first drill in Python when there is no progress", () => {
    expect(suggestDrill(drills, emptyProgress())).toMatchObject({ kind: "start", drill: { id: "loop-a" }, language: "python" });
  });

  it("follows topic order rather than file order", () => {
    const classFirst: DrillSummary[] = [{ id: "class-a", title: "Class A", prompt: "", difficulty: "easy", topic: "classes", step: 1, tags: ["classes"] }, ...drills];
    expect(suggestDrill(classFirst, emptyProgress())).toMatchObject({ drill: { id: "loop-a" } });
  });

  it("follows step order within a topic", () => {
    const reversed = [...drills].reverse();
    expect(suggestDrill(reversed, emptyProgress())).toMatchObject({ drill: { id: "loop-a" } });
  });

  it("continues the last drill, switching to the language still unsolved", () => {
    const progress = solve(emptyProgress(), "loop-b", ["python"]);
    expect(suggestDrill(drills, progress)).toMatchObject({ kind: "continue", drill: { id: "loop-b" }, language: "typescript" });
  });

  it("moves to the first unsolved drill once the last one is solved in both languages", () => {
    const progress = solve(emptyProgress(), "loop-a", ["python", "typescript"]);
    expect(suggestDrill(drills, progress)).toMatchObject({ kind: "next", drill: { id: "loop-b" }, language: "python" });
  });

  it("stays on the same path after finishing a drill, even when an earlier topic has gaps", () => {
    const withStrings: DrillSummary[] = [...drills, { id: "string-b", title: "String B", prompt: "", difficulty: "easy", topic: "strings", step: 2, tags: ["strings"] }];
    const progress = solve(emptyProgress(), "string-a", ["python", "typescript"]);
    expect(suggestDrill(withStrings, progress)).toMatchObject({ kind: "next", drill: { id: "string-b" }, language: "python" });
  });

  it("returns null when every drill is solved", () => {
    const progress = drills.reduce((next, drill) => solve(next, drill.id, ["python", "typescript"]), emptyProgress());
    expect(suggestDrill(drills, progress)).toBeNull();
  });
});

describe("filterDrills", () => {
  const progress = solve(emptyProgress(), "loop-a", ["python", "typescript"]);
  const ids = (filters: Parameters<typeof filterDrills>[2]) => filterDrills(drills, progress, filters).map((drill) => drill.id);

  it("filters by topic, difficulty and solved status together", () => {
    expect(ids({ topic: null, difficulty: "any", status: "all" })).toEqual(["loop-a", "loop-b", "string-a"]);
    expect(ids({ topic: "loops", difficulty: "any", status: "all" })).toEqual(["loop-a", "loop-b"]);
    expect(ids({ topic: null, difficulty: "medium", status: "all" })).toEqual(["loop-b"]);
    expect(ids({ topic: null, difficulty: "any", status: "solved" })).toEqual(["loop-a"]);
    expect(ids({ topic: "loops", difficulty: "any", status: "unsolved" })).toEqual(["loop-b"]);
  });
});

describe("pixel art", () => {
  const rows = ["ab.", ".bb"];
  const palette = { a: "#ff0000", b: "#00ff00" }

  it("merges runs of one color into one path per color", () => {
    expect(pixelArtLayers(rows, palette)).toEqual([
      { fill: "#ff0000", d: "M0 0h1v1h-1z" },
      { fill: "#00ff00", d: "M1 0h1v1h-1zM1 1h2v1h-2z" }
    ]);
  });

  it("refuses a pixel with no color", () => {
    expect(() => pixelArtLayers(["x"], palette)).toThrow("No color for \"x\" in row 0");
  });

  it("writes a crisp SVG sized to the grid", () => {
    expect(pixelArtSvg(rows, palette)).toMatch(/^<svg [^>]*viewBox="0 0 3 2" shape-rendering="crispEdges">/);
  });

  it("scales pixels into a centred RGBA buffer, over an optional background", () => {
    const pixels = pixelArtRgba(rows, palette, { size: 8, scale: 2, background: "#000010" });
    const at = (x: number, y: number) => [...pixels.subarray((y * 8 + x) * 4, (y * 8 + x) * 4 + 4)];
    expect(at(0, 0)).toEqual([0, 0, 16, 255]);
    expect(at(1, 2)).toEqual([255, 0, 0, 255]);
    expect(at(2, 2)).toEqual([255, 0, 0, 255]);
    expect(at(3, 2)).toEqual([0, 255, 0, 255]);
    expect(at(1, 4)).toEqual([0, 0, 16, 255]);
    expect(pixelArtRgba(rows, palette, { size: 6, scale: 1 })[3]).toBe(0);
  });
});
