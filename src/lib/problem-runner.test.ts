import { loadPyodide } from "pyodide";
import type { PyodideAPI } from "pyodide";
import { beforeAll, describe, expect, it } from "vitest";
import { entrySource, methodNameIn, problemFiles, sourceFiles } from "@/lib/helpers";
import { runPythonProblem, runTypeScriptProblem } from "@/lib/problem-runner";
import { loadProblems } from "@/lib/problems";
import type { ProblemRunResult } from "@/types/problem.types";

const problems = loadProblems();
const bank = problems.find((problem) => problem.id === "bank-system");
if (!bank) throw new Error("Problem bank-system not found");
const bankProblem = bank;
const scheduler = problems.find((problem) => problem.id === "task-scheduler");
if (!scheduler) throw new Error("Problem task-scheduler not found");
const schedulerProblem = scheduler;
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
    expect(failures(runTypeScriptProblem(problem, lastLevel, sourceFiles(problemFiles(problem, "typescript"), "solution")))).toEqual([]);
  });

  it("Python reference solution passes every level", () => {
    expect(failures(runPythonProblem(pyodide, problem, lastLevel, sourceFiles(problemFiles(problem, "python"), "solution")))).toEqual([]);
  });

  it("TypeScript starter code does not already pass level 1", () => {
    expect(runTypeScriptProblem(problem, 1, sourceFiles(problemFiles(problem, "typescript"), "starter")).passed).toBe(false);
  });

  it("Python starter code does not already pass level 1", () => {
    expect(runPythonProblem(pyodide, problem, 1, sourceFiles(problemFiles(problem, "python"), "starter")).passed).toBe(false);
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
    const result = runTypeScriptProblem(bankProblem, 1, entrySource(bankProblem, "typescript", "solution"));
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
    const result = runPythonProblem(pyodide, bankProblem, 4, entrySource(bankProblem, "python", "solution"));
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

describe("multi-file problems", () => {
  const typescriptFiles = sourceFiles(problemFiles(schedulerProblem, "typescript"), "solution");
  const pythonFiles = sourceFiles(problemFiles(schedulerProblem, "python"), "solution");
  const tsScheduler = "import { label } from \"./models\";\nexport class TaskScheduler { addTask() { return label(1); } }\n";
  const pyScheduler = "from models import label\n\n\nclass TaskScheduler:\n    def add_task(self, t, name, priority):\n        return label(1)\n";

  it("imports between TypeScript files", () => {
    const result = runTypeScriptProblem(schedulerProblem, 1, { "models.ts": "export const label = (n: number) => `task${n}`;\n", "scheduler.ts": tsScheduler });
    expect(result.outcomes[0]?.steps[0]?.status).toBe("pass");
  });

  it("reports a TypeScript import that doesn't resolve", () => {
    const result = runTypeScriptProblem(schedulerProblem, 1, { ...typescriptFiles, "scheduler.ts": "import { Task } from \"./nope\";\nexport class TaskScheduler { task = Task; }\n" });
    expect(result.loadError?.message).toBe("Cannot find module './nope'");
  });

  it("names the file a TypeScript syntax error is in", () => {
    const result = runTypeScriptProblem(schedulerProblem, 1, { ...typescriptFiles, "models.ts": "export class Task {\n  constructor(\n}\n" });
    expect(result.loadError).toMatchObject({ file: "models.ts", line: 3 });
  });

  it("imports between Python files and picks up edits on the next run", () => {
    const first = runPythonProblem(pyodide, schedulerProblem, 1, { "models.py": "def label(n):\n    return f'task{n}'\n", "scheduler.py": pyScheduler });
    expect(first.outcomes[0]?.steps[0]?.status).toBe("pass");
    const second = runPythonProblem(pyodide, schedulerProblem, 1, { "models.py": "def label(n):\n    return 'changed'\n", "scheduler.py": pyScheduler });
    expect(second.outcomes[0]?.steps[0]).toMatchObject({ status: "fail", actual: "changed" });
  });

  it("points a Python error at the file and line it happened in", () => {
    const result = runPythonProblem(pyodide, schedulerProblem, 1, { "models.py": "def label(n):\n    return 1 / 0\n", "scheduler.py": pyScheduler });
    expect(result.outcomes[0]?.steps[0]?.error).toEqual({ message: "ZeroDivisionError: division by zero", line: 2, file: "models.py" });
  });

  it("names the file a Python import error comes from", () => {
    const result = runPythonProblem(pyodide, schedulerProblem, 1, { ...pythonFiles, "scheduler.py": "from models import Missing\n" });
    expect(result.loadError).toMatchObject({ message: "ImportError: cannot import name 'Missing' from 'models' (/grindstone/modules/models.py)", line: 1, file: "scheduler.py" });
  });
});
