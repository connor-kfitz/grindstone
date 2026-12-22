import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { testsUpTo } from "@/lib/helpers";
import { loadProblems, parseProblem, problemsDir } from "@/lib/problems";

const sample = fs.readFileSync(path.join(problemsDir, "bank-system.json"), "utf8");

function withChange(change: (problem: { levels: { methods: { name: string; params: string[] }[]; tests: { steps: { call: string; args: unknown[] }[] }[] }[] } & Record<string, unknown>) => void): string {
  const problem = JSON.parse(sample) as Parameters<typeof change>[0];
  change(problem);
  return JSON.stringify(problem);
}

describe("parseProblem", () => {
  it("accepts a valid problem", () => {
    expect(parseProblem("bank-system.json", sample).id).toBe("bank-system");
  });

  it("rejects an unknown field", () => {
    expect(() => parseProblem("bank-system.json", withChange((problem) => (problem.levelz = [])))).toThrow(/levelz/);
  });

  it("rejects a file name that doesn't match the id", () => {
    expect(() => parseProblem("other.json", sample)).toThrow(/must match the problem id/);
  });

  it("rejects a class name that isn't PascalCase", () => {
    expect(() => parseProblem("bank-system.json", withChange((problem) => (problem.className = "bank")))).toThrow(/PascalCase/);
  });

  it("rejects a step that calls a method no level up to it describes", () => {
    const raw = withChange((problem) => {
      problem.levels[0]?.tests[0]?.steps.push({ call: "transfer", args: [9, "a", "b", 1], expected: null } as never);
    });
    expect(() => parseProblem("bank-system.json", raw)).toThrow(/level 1, .*transfer isn't described/);
  });

  it("rejects a step with the wrong number of arguments", () => {
    const raw = withChange((problem) => {
      const step = problem.levels[0]?.tests[0]?.steps[0];
      if (step) step.args = [1];
    });
    expect(() => parseProblem("bank-system.json", raw)).toThrow(/createAccount takes 2 argument\(s\), got 1/);
  });

  it("rejects a method described twice", () => {
    const raw = withChange((problem) => {
      const first = problem.levels[0]?.methods[0];
      if (first) problem.levels[1]?.methods.push(first);
    });
    expect(() => parseProblem("bank-system.json", raw)).toThrow(/createAccount is already described/);
  });
});

describe("testsUpTo", () => {
  it("collects every test up to a level, tagged with its level", () => {
    const problem = parseProblem("bank-system.json", sample);
    const tests = testsUpTo(problem, 2);
    expect(tests).toHaveLength((problem.levels[0]?.tests.length ?? 0) + (problem.levels[1]?.tests.length ?? 0));
    expect(tests[0]?.level).toBe(1);
    expect(tests.at(-1)?.level).toBe(2);
  });
});

describe("loadProblems", () => {
  it("loads every problem in the repo", () => {
    expect(loadProblems().length).toBeGreaterThan(0);
  });
});

describe("multi-file problems", () => {
  const scheduler = fs.readFileSync(path.join(problemsDir, "task-scheduler.json"), "utf8");

  function withFiles(change: (source: { entry: string; files: { name: string }[] }) => void) {
    const problem = JSON.parse(scheduler) as { languages: { python: { entry: string; files: { name: string }[] } } }
    change(problem.languages.python);
    return JSON.stringify(problem);
  }

  it("accepts a problem split into files", () => {
    expect(parseProblem("task-scheduler.json", scheduler).id).toBe("task-scheduler");
  });

  it("rejects an entry that isn't one of the files", () => {
    expect(() => parseProblem("task-scheduler.json", withFiles((source) => (source.entry = "main.py")))).toThrow(/entry main.py isn't one of the files/);
  });

  it("rejects a Python file name that can't be imported", () => {
    expect(() => parseProblem("task-scheduler.json", withFiles((source) => {
      const first = source.files[0];
      if (first) first.name = "my-models.py";
    }))).toThrow(/file name my-models.py must match/);
  });

  it("rejects duplicate file names", () => {
    expect(() => parseProblem("task-scheduler.json", withFiles((source) => {
      const first = source.files[0];
      if (first) first.name = "scheduler.py";
    }))).toThrow(/file names must be unique \(scheduler.py\)/);
  });
});
