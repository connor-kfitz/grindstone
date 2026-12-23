import { loadPyodide } from "pyodide";
import type { PyodideAPI } from "pyodide";
import { beforeAll, describe, expect, it } from "vitest";
import { runPythonDrill, runTypeScriptDrill } from "@/lib/drill-runner";
import { loadDrills } from "@/lib/drills";
import { withVariation } from "@/lib/helpers";
import type { DrillRunResult } from "@/types/runner.types";

const drills = loadDrills();
const everyVariation = drills.flatMap((drill) => (drill.variations.length > 0 ? drill.variations.map(({ variation }) => withVariation(drill, variation)) : [drill]));

function requireDrill(id: string) {
  const drill = drills.find((candidate) => candidate.id === id);
  if (!drill) throw new Error(`Drill ${id} not found`);
  return drill;
}

const sumDrill = requireDrill("for-loop-range");
const dogDrill = requireDrill("class-init-fields");
let pyodide: PyodideAPI;

beforeAll(async () => {
  pyodide = await loadPyodide();
}, 120_000);

function failures(result: DrillRunResult) {
  return result.outcomes.filter((outcome) => !outcome.passed);
}

describe.each(everyVariation)("drill $id $variation", (drill) => {
  it("TypeScript reference solution passes its own tests", () => {
    expect(failures(runTypeScriptDrill(drill, drill.languages.typescript.solution))).toEqual([]);
  });

  it("Python reference solution passes its own tests", () => {
    expect(failures(runPythonDrill(pyodide, drill, drill.languages.python.solution))).toEqual([]);
  });

  it("TypeScript starter code does not already pass", () => {
    expect(runTypeScriptDrill(drill, drill.languages.typescript.starter).passed).toBe(false);
  });

  it("Python starter code does not already pass", () => {
    expect(runPythonDrill(pyodide, drill, drill.languages.python.starter).passed).toBe(false);
  });
});

describe("runTypeScriptDrill", () => {
  it("reports the actual value of a wrong answer", () => {
    const result = runTypeScriptDrill(sumDrill, "function sumRange() { return 7; }");
    expect(result.passed).toBe(false);
    expect(result.outcomes[0]).toMatchObject({ actual: 7, expected: 10, passed: false });
  });

  it("reports a thrown error per test", () => {
    const result = runTypeScriptDrill(sumDrill, "function sumRange() { throw new Error(\"nope\"); }");
    expect(result.outcomes.every((outcome) => outcome.error?.message === "nope")).toBe(true);
  });

  it("fails to load when the function is missing", () => {
    const result = runTypeScriptDrill(sumDrill, "function other() {}");
    expect(result.passed).toBe(false);
    expect(result.loadError?.message).toMatch(/sumRange is not defined/);
  });

  it("reports a syntax error once, with its line", () => {
    const result = runTypeScriptDrill(sumDrill, "function sumRange() {\n  return (1;\n}\n");
    expect(result.loadError).toMatchObject({ line: 2 });
    expect(result.loadError?.message).toMatch(/^SyntaxError: /);
  });

  it("captures console output per test", () => {
    const result = runTypeScriptDrill(sumDrill, "function sumRange(a: number) { console.log(\"start\", a); return 0; }");
    expect(result.outcomes[0]?.output).toBe("start 0");
  });
});

describe("drills with a hidden check", () => {
  it("runs the check after the user's code in TypeScript and keeps each test's label", () => {
    const result = runTypeScriptDrill(dogDrill, dogDrill.languages.typescript.solution);
    expect(result.passed).toBe(true);
    expect(result.outcomes[0]?.label).toBe("Dog(\"Rex\", 3) has name \"Rex\" and age 3");
  });

  it("reports the missing class in TypeScript", () => {
    const result = runTypeScriptDrill(dogDrill, "// nothing yet\n");
    expect(result.loadError?.message ?? result.outcomes[0]?.error?.message).toMatch(/Dog is not defined/);
  });

  it("reports the missing class in Python", () => {
    const result = runPythonDrill(pyodide, dogDrill, "# nothing yet\n");
    expect(result.loadError?.message ?? result.outcomes[0]?.error?.message).toMatch(/name 'Dog' is not defined/);
  });
});

describe("runPythonDrill", () => {
  it("reports the actual value of a wrong answer", () => {
    const result = runPythonDrill(pyodide, sumDrill, "def sum_range(a, b, c):\n    return 7\n");
    expect(result.outcomes[0]).toMatchObject({ actual: 7, expected: 10, passed: false });
  });

  it("reports a syntax error once, trimmed to the user's line", () => {
    const result = runPythonDrill(pyodide, sumDrill, "x = 1\ndef sum_range(:\n");
    expect(result.loadError).toMatchObject({ line: 2 });
    expect(result.loadError?.message).toMatch(/^SyntaxError: /);
    expect(result.loadError?.message).not.toMatch(/_pyodide/);
  });

  it("reports a runtime error with the user's line", () => {
    const result = runPythonDrill(pyodide, sumDrill, "def sum_range(a, b, c):\n    return 1 / 0\n");
    expect(result.outcomes[0]?.error).toEqual({ message: "ZeroDivisionError: division by zero", line: 2 });
  });

  it("captures print output per test", () => {
    const result = runPythonDrill(pyodide, sumDrill, "def sum_range(a, b, c):\n    print('from', a)\n    return 0\n");
    expect(result.outcomes[0]?.output).toBe("from 0");
    expect(result.outcomes[1]?.output).toMatch(/^from /);
  });

  it("does not leak definitions between runs", () => {
    runPythonDrill(pyodide, sumDrill, sumDrill.languages.python.solution);
    const result = runPythonDrill(pyodide, sumDrill, "x = 1\n");
    expect(result.passed).toBe(false);
  });
});
