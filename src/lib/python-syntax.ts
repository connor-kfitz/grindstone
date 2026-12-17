import type { PyodideAPI } from "pyodide";
import type { CodeIssue } from "@/types/runner.types";

const checker = [
  "import json as __grindstone_json",
  "def __grindstone_check(source):",
  "    try:",
  "        compile(source, '<drill>', 'exec', dont_inherit=True)",
  "    except SyntaxError as error:",
  "        line = error.lineno or 1",
  "        column = error.offset or 1",
  "        return __grindstone_json.dumps({",
  "            'line': line,",
  "            'column': column,",
  "            'endLine': error.end_lineno or line,",
  "            'endColumn': error.end_offset or column,",
  "            'message': error.msg",
  "        })",
  "    return 'null'"
].join("\n");

function widen(issue: CodeIssue): CodeIssue {
  const empty = issue.endLine < issue.line || (issue.endLine === issue.line && issue.endColumn <= issue.column);
  return empty ? { ...issue, endLine: issue.line, endColumn: issue.column + 1 } : issue;
}

export function checkPythonSyntax(pyodide: PyodideAPI, code: string): CodeIssue | null {
  const namespace = pyodide.globals.get("dict")();
  try {
    pyodide.runPython(checker, { globals: namespace });
    const check = namespace.get("__grindstone_check");
    try {
      const issue = JSON.parse(check(code) as string) as CodeIssue | null;
      return issue && widen(issue);
    } finally {
      check.destroy();
    }
  } finally {
    namespace.destroy();
  }
}
