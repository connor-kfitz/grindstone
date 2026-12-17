import { loadPyodide } from "pyodide";
import type { PyodideAPI } from "pyodide";
import { beforeAll, describe, expect, it } from "vitest";
import { loadDrills } from "@/lib/drills";
import { checkPythonSyntax } from "@/lib/python-syntax";

let pyodide: PyodideAPI;

beforeAll(async () => {
  pyodide = await loadPyodide();
}, 120_000);

describe("checkPythonSyntax", () => {
  it("accepts every drill's Python starter and solution", () => {
    for (const drill of loadDrills()) {
      expect(checkPythonSyntax(pyodide, drill.languages.python.starter), drill.id).toBeNull();
      expect(checkPythonSyntax(pyodide, drill.languages.python.solution), drill.id).toBeNull();
    }
  });

  it("reports a missing colon with its line and column", () => {
    expect(checkPythonSyntax(pyodide, "x = 1\ndef f()\n    return 1\n")).toEqual({
      line: 2, column: 8, endLine: 2, endColumn: 9, message: "expected ':'"
    });
  });

  it("reports an indentation error", () => {
    const issue = checkPythonSyntax(pyodide, "def f():\nreturn 1\n");
    expect(issue).toMatchObject({ line: 2, message: expect.stringMatching(/indented block/) });
  });

  it("reports compile-time errors that parsing alone would miss", () => {
    expect(checkPythonSyntax(pyodide, "return 1\n")).toMatchObject({ line: 1, message: "'return' outside function" });
  });

  it("does not run the code", () => {
    expect(checkPythonSyntax(pyodide, "while True:\n    pass\n")).toBeNull();
  });

  it("always marks at least one character", () => {
    const issue = checkPythonSyntax(pyodide, "x = (1,\n");
    expect(issue).not.toBeNull();
    if (!issue) return;
    expect(issue.endLine > issue.line || issue.endColumn > issue.column).toBe(true);
  });
});
