import { describe, expect, it } from "vitest";

import { emptyProgress, errorLocation, methodSignature, outcomesByLevel, problemFiles, problemLevelState, problemProgressLabel, problemStatus, problemSummary, pythonErrorIn, resultSummary, withProblemRun } from "@/lib/helpers";
import { loadProblems } from "@/lib/problems";
import { parseProgress } from "@/lib/progress";
import type { ProblemRunRecord, ProgressData } from "@/types/progress.types";

const problem = { id: "bank-system", levels: [{}, {}, {}, {}] as never[] }
const at = new Date(2026, 11, 21);

function solve(progress: ProgressData, run: Partial<ProblemRunRecord>) {
  return withProblemRun(progress, { problemId: problem.id, language: "python", level: 1, passed: true, counted: true, at, ...run });
}

describe("methodSignature", () => {
  it("names the method and its parameters the way each language does", () => {
    const method = { name: "createAccount", params: ["timestamp", "accountId"] }
    expect(methodSignature(method, "python")).toBe("create_account(timestamp, account_id)");
    expect(methodSignature(method, "typescript")).toBe("createAccount(timestamp, accountId)");
  });
});

describe("outcomesByLevel", () => {
  it("groups outcomes by level in level order and counts the passes", () => {
    const groups = outcomesByLevel([{ level: 2, passed: true }, { level: 1, passed: false }, { level: 1, passed: true }]);
    expect(groups.map(({ level, passed, outcomes }) => [level, passed, outcomes.length])).toEqual([[1, 1, 2], [2, 1, 1]]);
  });
});

describe("problemLevelState", () => {
  it("starts on level 1 with nothing passed", () => {
    expect(problemLevelState(emptyProgress(), problem, "python")).toEqual({ passed: 0, current: 1, total: 4, solved: false });
  });

  it("unlocks the next level after a pass, per language", () => {
    const progress = solve(emptyProgress(), { level: 1 });
    expect(problemLevelState(progress, problem, "python")).toMatchObject({ passed: 1, current: 2 });
    expect(problemLevelState(progress, problem, "typescript")).toMatchObject({ passed: 0, current: 1 });
  });

  it("stays on the last level once every level passes", () => {
    const progress = solve(emptyProgress(), { level: 4 });
    expect(problemLevelState(progress, problem, "python")).toEqual({ passed: 4, current: 4, total: 4, solved: true });
    expect(problemStatus(progress, problem)).toEqual({ python: true, typescript: false });
  });
});

describe("withProblemRun", () => {
  it("counts attempts, keeps the highest level passed and never drops it on a later failure", () => {
    const progress = solve(solve(solve(emptyProgress(), { level: 1 }), { level: 2 }), { level: 2, passed: false });
    expect(progress.problems[problem.id]?.python).toMatchObject({ attempts: 3, level: 2 });
  });

  it("adds counted runs to the day's activity and leaves drill progress alone", () => {
    const progress = solve(solve(emptyProgress(), { counted: true }), { counted: false });
    expect(Object.values(progress.days)).toEqual([1]);
    expect(progress.drills).toEqual({});
    expect(progress.last).toBeNull();
  });

  it("round-trips through parseProgress", () => {
    const progress = solve(emptyProgress(), { level: 3 });
    expect(parseProgress(JSON.stringify(progress))).toEqual(progress);
  });
});

describe("parseProgress", () => {
  it("keeps progress saved before problems existed", () => {
    const saved = { version: 1, drills: { "loop-a": { python: { attempts: 1, passed: true, lastRunAt: at.toISOString() } } }, days: {}, last: null }
    expect(parseProgress(JSON.stringify(saved))).toEqual({ ...saved, problems: {}, reviews: {} });
  });
});

describe("resultSummary", () => {
  it("counts problem tests the same way as drill tests", () => {
    expect(resultSummary({ language: "python", level: 2, passed: false, outcomes: [{ level: 1, label: "a", passed: true, steps: [] }, { level: 2, label: "b", passed: false, steps: [] }] })).toBe("1 of 2 tests passed");
  });
});

describe("problemProgressLabel", () => {
  it("reads not started, the current level, or solved", () => {
    expect(problemProgressLabel(problemLevelState(emptyProgress(), problem, "python"))).toBe("Not started");
    expect(problemProgressLabel(problemLevelState(solve(emptyProgress(), { level: 1 }), problem, "python"))).toBe("Level 2 of 4");
    expect(problemProgressLabel(problemLevelState(solve(emptyProgress(), { level: 4 }), problem, "python"))).toBe("Solved");
  });
});

describe("problemSummary", () => {
  it("keeps what the home page shows and drops prompts, tests and solutions", () => {
    const [first] = loadProblems();
    if (!first) throw new Error("No problems found");
    const summary = problemSummary(first);
    expect(Object.keys(summary).sort()).toEqual(["difficulty", "id", "levels", "summary", "tags", "title"]);
    expect(summary.levels).toEqual(first.levels.map((level) => ({ title: level.title })));
  });
});

describe("problemFiles", () => {
  it("treats a single-file problem as one solution file that is also the entry", () => {
    const languages = { python: { starter: "s", solution: "x" }, typescript: { starter: "s", solution: "y" } }
    expect(problemFiles({ languages }, "typescript")).toEqual({ entry: "solution.ts", files: [{ name: "solution.ts", starter: "s", solution: "y" }] });
  });
});

describe("pythonErrorIn", () => {
  it("takes the last frame in one of the user's files, by base name", () => {
    const traceback = [
      "Traceback (most recent call last):",
      "  File \"/lib/python3.13/site-packages/_pyodide/_base.py\", line 597, in eval_code",
      "  File \"scheduler.py\", line 4, in add_task",
      "  File \"/grindstone/modules/models.py\", line 2, in label",
      "ZeroDivisionError: division by zero"
    ].join("\n");
    expect(pythonErrorIn(traceback, ["models.py", "scheduler.py"])).toEqual({ message: "ZeroDivisionError: division by zero", line: 2, file: "models.py" });
    expect(pythonErrorIn(traceback, ["other.py"])).toEqual({ message: "ZeroDivisionError: division by zero", line: null });
  });
});

describe("errorLocation", () => {
  it("names the file only when the error has one", () => {
    expect(errorLocation({ message: "x", line: 3 })).toBe("Line 3");
    expect(errorLocation({ message: "x", line: 3, file: "models.py" })).toBe("models.py, line 3");
    expect(errorLocation({ message: "x", line: null })).toBeNull();
  });
});
