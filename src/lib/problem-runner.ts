import type { PyodideAPI } from "pyodide";
import type { PyProxy } from "pyodide/ffi";
import { pythonSolutionFile, transpileTypeScript, typeScriptSyntaxError } from "@/lib/drill-runner";
import { clipOutput, errorMessage, formatLogged, isJsonEqual, methodNameIn, pythonErrorSummary, testsUpTo } from "@/lib/helpers";
import type { CallStep, LeveledTest, Problem, ProblemRunResult, ProblemTestOutcome, StepOutcome } from "@/types/problem.types";
import type { DrillLanguageId, JsonValue, RunError } from "@/types/runner.types";

function summarize(language: DrillLanguageId, level: number, outcomes: ProblemTestOutcome[], loadError?: RunError): ProblemRunResult {
  const result: ProblemRunResult = { language, level, passed: !loadError && outcomes.every((outcome) => outcome.passed), outcomes }
  if (loadError) result.loadError = loadError;
  return result;
}

function notRunSteps(test: LeveledTest): StepOutcome[] {
  return test.steps.map((step) => ({ ...step, status: "not-run" }));
}

function notRun(problem: Problem, language: DrillLanguageId, level: number, loadError: RunError): ProblemRunResult {
  const outcomes = testsUpTo(problem, level).map((test) => ({ level: test.level, label: test.label, passed: false, steps: notRunSteps(test) }));
  return summarize(language, level, outcomes, loadError);
}

function runTest(test: LeveledTest, start: () => CallStep, describe: (error: unknown) => RunError, output: string[]): ProblemTestOutcome {
  output.length = 0;
  const outcome: ProblemTestOutcome = { level: test.level, label: test.label, passed: false, steps: notRunSteps(test) }
  let callStep: CallStep;
  try {
    callStep = start();
  } catch (error) {
    outcome.error = describe(error);
    return withOutput(outcome, output);
  }

  for (const [index, step] of test.steps.entries()) {
    try {
      const actual = callStep(step.call, step.args);
      const passed = isJsonEqual(actual, step.expected);
      outcome.steps[index] = { ...step, actual, status: passed ? "pass" : "fail" }
      if (!passed) return withOutput(outcome, output);
    } catch (error) {
      outcome.steps[index] = { ...step, status: "fail", error: describe(error) }
      return withOutput(outcome, output);
    }
  }
  outcome.passed = true;
  return withOutput(outcome, output);
}

function withOutput(outcome: ProblemTestOutcome, output: string[]): ProblemTestOutcome {
  const text = clipOutput(output.join("\n"));
  return text ? { ...outcome, output: text } : outcome;
}

function typescriptError(error: unknown): RunError {
  return { message: errorMessage(error), line: null }
}

export function runTypeScriptProblem(problem: Problem, level: number, code: string): ProblemRunResult {
  const { className } = problem;
  const syntaxError = typeScriptSyntaxError(code);
  if (syntaxError) return notRun(problem, "typescript", level, syntaxError);

  const output: string[] = [];
  const log = (...values: unknown[]) => {
    output.push(formatLogged(values));
  }
  const capturedConsole = { log, info: log, warn: log, error: log, debug: log }
  let SolutionClass: new () => Record<string, unknown>;

  try {
    const body = `${transpileTypeScript(code)}\nreturn typeof ${className} === "function" ? ${className} : undefined;`;
    const loaded: unknown = new Function("console", body)(capturedConsole);
    if (typeof loaded !== "function") throw new Error(`Class ${className} is not defined`);
    SolutionClass = loaded as new () => Record<string, unknown>;
  } catch (error) {
    return notRun(problem, "typescript", level, typescriptError(error));
  }

  const start = (): CallStep => {
    const instance = new SolutionClass();
    return (call, args) => {
      const method = instance[call];
      if (typeof method !== "function") throw new TypeError(`${className} has no method ${call}()`);
      const returned: unknown = method.apply(instance, structuredClone(args));
      return JSON.parse(JSON.stringify(returned ?? null)) as JsonValue;
    }
  }

  const outcomes = testsUpTo(problem, level).map((test) => runTest(test, start, typescriptError, output));
  return summarize("typescript", level, outcomes);
}

export function runPythonProblem(pyodide: PyodideAPI, problem: Problem, level: number, code: string): ProblemRunResult {
  const { className } = problem;
  const namespace = pyodide.globals.get("dict")();
  const output: string[] = [];
  const instances: PyProxy[] = [];
  const describe = (error: unknown) => pythonErrorSummary(errorMessage(error), pythonSolutionFile);
  pyodide.setStdout({ batched: (line) => output.push(line) });

  try {
    try {
      pyodide.runPython(code, { globals: namespace, filename: pythonSolutionFile });
      pyodide.runPython(
        [
          "import json as __grindstone_json",
          `def __grindstone_new():`,
          `    return ${className}()`,
          "def __grindstone_step(instance, name, args_json):",
          "    return __grindstone_json.dumps(getattr(instance, name)(*__grindstone_json.loads(args_json)))"
        ].join("\n"),
        { globals: namespace, filename: "<grindstone>" }
      );
    } catch (error) {
      return notRun(problem, "python", level, describe(error));
    }
    if (!namespace.has(className)) return notRun(problem, "python", level, { message: `NameError: name '${className}' is not defined`, line: null });

    const create = namespace.get("__grindstone_new");
    const step = namespace.get("__grindstone_step");
    const start = (): CallStep => {
      const instance = create() as PyProxy;
      instances.push(instance);
      return (call, args) => JSON.parse(step(instance, methodNameIn(call, "python"), JSON.stringify(args)) as string) as JsonValue;
    }

    const outcomes = testsUpTo(problem, level).map((test) => runTest(test, start, describe, output));
    create.destroy();
    step.destroy();
    return summarize("python", level, outcomes);
  } finally {
    instances.forEach((instance) => instance.destroy());
    pyodide.setStdout();
    namespace.destroy();
  }
}
