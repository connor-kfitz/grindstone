import ts from "typescript";

import type { PyodideAPI } from "pyodide";
import { errorMessage, isJsonEqual } from "@/lib/helpers";
import type { Drill } from "@/types/drill.types";
import type { DrillLanguageId, DrillRunResult, JsonValue, TestOutcome } from "@/types/runner.types";

function summarize(language: DrillLanguageId, outcomes: TestOutcome[]): DrillRunResult {
  return { language, passed: outcomes.every((outcome) => outcome.passed), outcomes }
}

function failEveryTest(drill: Drill, error: unknown): TestOutcome[] {
  return drill.tests.map((test) => ({ ...test, passed: false, error: errorMessage(error) }));
}

function outcomeFor(test: Drill["tests"][number], produce: () => JsonValue): TestOutcome {
  try {
    const actual = produce();
    return { ...test, actual, passed: isJsonEqual(actual, test.expected) }
  } catch (error) {
    return { ...test, passed: false, error: errorMessage(error) }
  }
}

export function transpileTypeScript(code: string): string {
  return ts.transpileModule(code, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }
  }).outputText;
}

export function runTypeScriptDrill(drill: Drill, code: string): DrillRunResult {
  const { functionName, check } = drill.languages.typescript;
  let solve: (...args: JsonValue[]) => unknown;

  try {
    const loaded: unknown = new Function(`${transpileTypeScript(check ? `${code}\n${check}` : code)}\nreturn typeof ${functionName} === "function" ? ${functionName} : undefined;`)();
    if (typeof loaded !== "function") throw new Error(`Function ${functionName} is not defined`);
    solve = loaded as (...args: JsonValue[]) => unknown;
  } catch (error) {
    return summarize("typescript", failEveryTest(drill, error));
  }

  const outcomes = drill.tests.map((test) => outcomeFor(test, () => {
    const structuredArgs = structuredClone(test.args);
    return JSON.parse(JSON.stringify(solve(...structuredArgs) ?? null)) as JsonValue;
  }));
  return summarize("typescript", outcomes);
}

export function runPythonDrill(pyodide: PyodideAPI, drill: Drill, code: string): DrillRunResult {
  const { functionName, check } = drill.languages.python;
  const namespace = pyodide.globals.get("dict")();

  try {
    pyodide.runPython(code, { globals: namespace });
    if (check) pyodide.runPython(check, { globals: namespace });
    pyodide.runPython(
      [
        "import json as __grindstone_json",
        "def __grindstone_call(args_json):",
        `    return __grindstone_json.dumps(${functionName}(*__grindstone_json.loads(args_json)))`
      ].join("\n"),
      { globals: namespace }
    );
  } catch (error) {
    namespace.destroy();
    return summarize("python", failEveryTest(drill, error));
  }

  const call = namespace.get("__grindstone_call");
  const outcomes = drill.tests.map((test) => outcomeFor(test, () => JSON.parse(call(JSON.stringify(test.args)) as string) as JsonValue));

  call.destroy();
  namespace.destroy();
  return summarize("python", outcomes);
}
