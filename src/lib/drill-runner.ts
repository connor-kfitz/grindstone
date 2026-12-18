import ts from "typescript";

import type { PyodideAPI } from "pyodide";
import { clipOutput, errorMessage, isJsonEqual, pythonErrorSummary } from "@/lib/helpers";
import type { Drill } from "@/types/drill.types";
import type { DrillLanguageId, DrillRunResult, JsonValue, RunError, TestOutcome } from "@/types/runner.types";

export const pythonSolutionFile = "solution.py";

function summarize(language: DrillLanguageId, outcomes: TestOutcome[], loadError?: RunError): DrillRunResult {
  const result: DrillRunResult = { language, passed: !loadError && outcomes.every((outcome) => outcome.passed), outcomes }
  if (loadError) result.loadError = loadError;
  return result;
}

function notRun(drill: Drill, language: DrillLanguageId, loadError: RunError): DrillRunResult {
  return summarize(language, drill.tests.map((test) => ({ ...test, passed: false })), loadError);
}

function withOutput(outcome: TestOutcome, output: string[]): TestOutcome {
  const text = clipOutput(output.join("\n"));
  return text ? { ...outcome, output: text } : outcome;
}

function outcomeFor(test: Drill["tests"][number], produce: () => JsonValue, describeError: (error: unknown) => RunError): TestOutcome {
  try {
    const actual = produce();
    return { ...test, actual, passed: isJsonEqual(actual, test.expected) }
  } catch (error) {
    return { ...test, passed: false, error: describeError(error) }
  }
}

function typescriptError(error: unknown): RunError {
  return { message: errorMessage(error), line: null }
}

function formatLogged(values: unknown[]) {
  return values.map((value) => (typeof value === "string" ? value : JSON.stringify(value) ?? String(value))).join(" ");
}

export function transpileTypeScript(code: string): string {
  return ts.transpileModule(code, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }
  }).outputText;
}

export function typeScriptSyntaxError(code: string): RunError | null {
  const { diagnostics } = ts.transpileModule(code, {
    reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }
  });
  const first = diagnostics?.[0];
  if (!first) return null;
  const line = first.file && first.start !== undefined ? first.file.getLineAndCharacterOfPosition(first.start).line + 1 : null;
  return { message: `SyntaxError: ${ts.flattenDiagnosticMessageText(first.messageText, "\n")}`, line }
}

export function runTypeScriptDrill(drill: Drill, code: string): DrillRunResult {
  const { functionName, check } = drill.languages.typescript;
  const syntaxError = typeScriptSyntaxError(code);
  if (syntaxError) return notRun(drill, "typescript", syntaxError);

  const output: string[] = [];
  const log = (...values: unknown[]) => {
    output.push(formatLogged(values));
  }
  const capturedConsole = { log, info: log, warn: log, error: log, debug: log }
  let solve: (...args: JsonValue[]) => unknown;

  try {
    const body = `${transpileTypeScript(check ? `${code}\n${check}` : code)}\nreturn typeof ${functionName} === "function" ? ${functionName} : undefined;`;
    const loaded: unknown = new Function("console", body)(capturedConsole);
    if (typeof loaded !== "function") throw new Error(`Function ${functionName} is not defined`);
    solve = loaded as (...args: JsonValue[]) => unknown;
  } catch (error) {
    return notRun(drill, "typescript", typescriptError(error));
  }

  const outcomes = drill.tests.map((test) => {
    output.length = 0;
    const outcome = outcomeFor(test, () => {
      const structuredArgs = structuredClone(test.args);
      return JSON.parse(JSON.stringify(solve(...structuredArgs) ?? null)) as JsonValue;
    }, typescriptError);
    return withOutput(outcome, output);
  });
  return summarize("typescript", outcomes);
}

export function runPythonDrill(pyodide: PyodideAPI, drill: Drill, code: string): DrillRunResult {
  const { functionName, check } = drill.languages.python;
  const namespace = pyodide.globals.get("dict")();
  const output: string[] = [];
  const describe = (error: unknown) => pythonErrorSummary(errorMessage(error), pythonSolutionFile);
  pyodide.setStdout({ batched: (line) => output.push(line) });

  try {
    try {
      pyodide.runPython(code, { globals: namespace, filename: pythonSolutionFile });
      if (check) pyodide.runPython(check, { globals: namespace, filename: "<check>" });
      pyodide.runPython(
        [
          "import json as __grindstone_json",
          "def __grindstone_call(args_json):",
          `    return __grindstone_json.dumps(${functionName}(*__grindstone_json.loads(args_json)))`
        ].join("\n"),
        { globals: namespace, filename: "<grindstone>" }
      );
    } catch (error) {
      return notRun(drill, "python", describe(error));
    }

    const call = namespace.get("__grindstone_call");
    const outcomes = drill.tests.map((test) => {
      output.length = 0;
      const outcome = outcomeFor(test, () => JSON.parse(call(JSON.stringify(test.args)) as string) as JsonValue, describe);
      return withOutput(outcome, output);
    });
    call.destroy();
    return summarize("python", outcomes);
  } finally {
    pyodide.setStdout();
    namespace.destroy();
  }
}
