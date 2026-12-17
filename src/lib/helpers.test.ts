import { describe, expect, it } from "vitest";

import {
  activityWeeks,
  currentStreak,
  dateKey,
  drillPath,
  drillStatus,
  emptyProgress,
  errorMessage,
  filterDrills,
  formatCall,
  inPathOrder,
  isJsonEqual,
  resultSummary,
  suggestDrill,
  topicSummaries,
  withRun
} from "@/lib/helpers";
import type { DrillSummary } from "@/types/drill.types";
import type { ProgressData } from "@/types/progress.types";

describe("formatCall", () => {
  it("renders a call with JSON arguments", () => {
    expect(formatCall("sumRange", [0, 5, 1])).toBe("sumRange(0, 5, 1)");
    expect(formatCall("join", [["a", "b"], "-"])).toBe("join([\"a\",\"b\"], \"-\")");
    expect(formatCall("noArgs", [])).toBe("noArgs()");
  });
});

describe("resultSummary", () => {
  const outcome = (passed: boolean) => ({ args: [], expected: 1, passed });

  it("counts passing tests", () => {
    expect(resultSummary({ language: "python", passed: true, outcomes: [outcome(true), outcome(true)] })).toBe("All 2 tests passed");
    expect(resultSummary({ language: "python", passed: false, outcomes: [outcome(true), outcome(false), outcome(false)] })).toBe("1 of 3 tests passed");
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
  return languages.reduce((next, language) => withRun(next, { drillId, language, passed: true, at }), progress);
}

describe("withRun", () => {
  it("counts attempts, keeps a pass once earned, and logs the day", () => {
    const at = day("2026-12-16");
    let progress = withRun(emptyProgress(), { drillId: "loop-a", language: "python", passed: false, at });
    progress = withRun(progress, { drillId: "loop-a", language: "python", passed: true, at });
    progress = withRun(progress, { drillId: "loop-a", language: "python", passed: false, at });
    expect(progress.drills["loop-a"]?.python).toMatchObject({ attempts: 3, passed: true });
    expect(progress.days["2026-12-16"]).toBe(3);
    expect(progress.last).toEqual({ drillId: "loop-a", language: "python" });
    expect(drillStatus(progress, "loop-a")).toEqual({ python: true, typescript: false });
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

describe("topicSummaries", () => {
  it("counts solved drills per topic and per language", () => {
    const progress = solve(solve(emptyProgress(), "loop-a", ["python", "typescript"]), "loop-b", ["typescript"]);
    const loops = topicSummaries(drills, progress).find((summary) => summary.topic === "loops");
    expect(loops).toEqual({ topic: "loops", label: "Loops", total: 2, solved: 1, python: 1, typescript: 2 });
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
