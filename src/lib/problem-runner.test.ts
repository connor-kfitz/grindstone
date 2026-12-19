import { loadPyodide } from "pyodide";
import type { PyodideAPI } from "pyodide";
import { beforeAll, describe, expect, it } from "vitest";
import { methodNameIn } from "@/lib/helpers";
import { runPythonProblem, runTypeScriptProblem } from "@/lib/problem-runner";
import { loadProblems } from "@/lib/problems";
import type { ProblemRunResult } from "@/types/problem.types";

const problems = loadProblems();
const bank = problems.find((problem) => problem.id === "bank-system");
if (!bank) throw new Error("Problem bank-system not found");
const bankProblem = bank;
let pyodide: PyodideAPI;

beforeAll(async () => {
  pyodide = await loadPyodide();
}, 120_000);

function failures(result: ProblemRunResult) {
  return result.outcomes.filter((outcome) => !outcome.passed);
}

describe.each(problems)("problem $id", (problem) => {
  const lastLevel = problem.levels.length;

  it("TypeScript reference solution passes every level", () => {
    expect(failures(runTypeScriptProblem(problem, lastLevel, problem.languages.typescript.solution))).toEqual([]);
  });

  it("Python reference solution passes every level", () => {
    expect(failures(runPythonProblem(pyodide, problem, lastLevel, problem.languages.python.solution))).toEqual([]);
  });

  it("TypeScript starter code does not already pass level 1", () => {
    expect(runTypeScriptProblem(problem, 1, problem.languages.typescript.starter).passed).toBe(false);
  });

  it("Python starter code does not already pass level 1", () => {
    expect(runPythonProblem(pyodide, problem, 1, problem.languages.python.starter).passed).toBe(false);
  });
});

describe("methodNameIn", () => {
  it("turns camelCase method names into snake_case for Python only", () => {
    expect(methodNameIn("createAccount", "python")).toBe("create_account");
    expect(methodNameIn("topSpenders", "typescript")).toBe("topSpenders");
  });
});

describe("runTypeScriptProblem", () => {
  it("runs only the tests up to the chosen level", () => {
    const result = runTypeScriptProblem(bankProblem, 1, bankProblem.languages.typescript.solution);
    expect(result.outcomes.every((outcome) => outcome.level === 1)).toBe(true);
    expect(result).toMatchObject({ level: 1, passed: true });
  });

  it("stops a test at its first wrong step and marks the rest not run", () => {
    const result = runTypeScriptProblem(bankProblem, 1, "class Bank { createAccount() { return true; } }");
    const first = result.outcomes[0];
    expect(first?.passed).toBe(false);
    expect(first?.steps.map((step) => step.status)).toEqual(["pass", "fail", "not-run"]);
    expect(first?.steps[1]).toMatchObject({ actual: true, expected: false });
  });

  it("reports a missing method on the step that calls it", () => {
    const result = runTypeScriptProblem(bankProblem, 1, "class Bank { createAccount() { return true; } }");
    const deposit = result.outcomes[1]?.steps[1];
    expect(deposit?.error?.message).toBe("Bank has no method deposit()");
  });

  it("fails to load when the class is missing", () => {
    const result = runTypeScriptProblem(bankProblem, 1, "class Other {}");
    expect(result.loadError?.message).toBe("Class Bank is not defined");
    expect(result.outcomes.every((outcome) => outcome.steps.every((step) => step.status === "not-run"))).toBe(true);
  });

  it("gives every test a fresh instance", () => {
    const code = "class Bank { opened = new Set<string>(); createAccount(_t: number, id: string) { if (this.opened.has(id)) return false; this.opened.add(id); return true; } }";
    const result = runTypeScriptProblem(bankProblem, 1, code);
    expect(result.outcomes[0]?.passed).toBe(true);
    expect(result.outcomes[1]?.steps[0]?.status).toBe("pass");
  });

  it("captures console output per test", () => {
    const result = runTypeScriptProblem(bankProblem, 1, "class Bank { createAccount(t: number) { console.log(\"at\", t); return true; } }");
    expect(result.outcomes[0]?.output).toBe("at 1\nat 2");
  });
});

describe("runPythonProblem", () => {
  it("calls the snake_case methods", () => {
    const result = runPythonProblem(pyodide, bankProblem, 4, bankProblem.languages.python.solution);
    expect(result.passed).toBe(true);
  });

  it("reports a missing method on the step that calls it", () => {
    const result = runPythonProblem(pyodide, bankProblem, 1, "class Bank:\n    def create_account(self, t, account_id):\n        return True\n");
    expect(result.outcomes[1]?.steps[1]?.error?.message).toBe("AttributeError: 'Bank' object has no attribute 'deposit'");
  });

  it("reports a runtime error with the user's line", () => {
    const result = runPythonProblem(pyodide, bankProblem, 1, "class Bank:\n    def create_account(self, t, account_id):\n        return 1 / 0\n");
    expect(result.outcomes[0]?.steps[0]?.error).toEqual({ message: "ZeroDivisionError: division by zero", line: 3 });
  });

  it("reports a constructor error on the test", () => {
    const result = runPythonProblem(pyodide, bankProblem, 1, "class Bank:\n    def __init__(self):\n        raise ValueError('nope')\n");
    expect(result.outcomes[0]?.error).toEqual({ message: "ValueError: nope", line: 3 });
  });

  it("fails to load when the class is missing", () => {
    const result = runPythonProblem(pyodide, bankProblem, 1, "x = 1\n");
    expect(result.loadError?.message).toBe("NameError: name 'Bank' is not defined");
  });

  it("reports a syntax error once, with its line", () => {
    const result = runPythonProblem(pyodide, bankProblem, 1, "class Bank:\n    def create_account(self:\n");
    expect(result.loadError?.line).toBe(2);
    expect(result.loadError?.message).toMatch(/^SyntaxError: /);
  });

  it("captures print output per test", () => {
    const result = runPythonProblem(pyodide, bankProblem, 1, "class Bank:\n    def create_account(self, t, account_id):\n        print('at', t)\n        return True\n");
    expect(result.outcomes[0]?.output).toBe("at 1\nat 2");
  });
});
