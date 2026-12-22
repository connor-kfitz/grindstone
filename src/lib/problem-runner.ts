import ts from "typescript";

import type { PyodideAPI } from "pyodide";
import type { PyProxy } from "pyodide/ffi";
import { typeScriptSyntaxError } from "@/lib/drill-runner";
import { clipOutput, errorMessage, formatLogged, isJsonEqual, methodNameIn, problemFiles, pythonErrorIn, testsUpTo } from "@/lib/helpers";
import type { CallStep, LeveledTest, Problem, ProblemRunResult, ProblemTestOutcome, SourceFiles, StepOutcome } from "@/types/problem.types";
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

export const pythonModulesDir = "/grindstone/modules";

function sourcesFor(problem: Problem, language: DrillLanguageId, code: string | SourceFiles) {
  const { entry, files } = problemFiles(problem, language);
  const sources = typeof code === "string" ? { [entry]: code } : code;
  return { entry, sources, multiFile: files.length > 1 }
}

function transpileCommonJs(code: string) {
  return ts.transpileModule(code, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }
  }).outputText;
}

function moduleName(specifier: string) {
  const name = specifier.replace(/^\.\//, "");
  return name.endsWith(".ts") ? name : `${name}.ts`;
}

function loadTypeScriptClass(sources: SourceFiles, entry: string, className: string, console: Record<string, (...values: unknown[]) => void>): unknown {
  const cache = new Map<string, { exports: Record<string, unknown> }>();
  const run = (name: string, suffix: string) => {
    const record = { exports: {} as Record<string, unknown> }
    cache.set(name, record);
    return new Function("exports", "require", "module", "console", `${transpileCommonJs(sources[name] ?? "")}${suffix}`)(record.exports, require, record, console) as unknown;
  }
  const require = (specifier: string) => {
    const name = moduleName(specifier);
    if (!(name in sources) || !specifier.startsWith("./")) throw new Error(`Cannot find module '${specifier}'`);
    const cached = cache.get(name);
    if (cached) return cached.exports;
    run(name, "");
    return cache.get(name)?.exports;
  }
  return run(entry, `\nreturn typeof ${className} === "function" ? ${className} : undefined;`);
}

export function runTypeScriptProblem(problem: Problem, level: number, code: string | SourceFiles): ProblemRunResult {
  const { className } = problem;
  const { entry, sources, multiFile } = sourcesFor(problem, "typescript", code);
  for (const [name, source] of Object.entries(sources)) {
    const syntaxError = typeScriptSyntaxError(source);
    if (syntaxError) return notRun(problem, "typescript", level, multiFile ? { ...syntaxError, file: name } : syntaxError);
  }

  const output: string[] = [];
  const log = (...values: unknown[]) => {
    output.push(formatLogged(values));
  }
  const capturedConsole = { log, info: log, warn: log, error: log, debug: log }
  let SolutionClass: new () => Record<string, unknown>;

  try {
    const loaded = loadTypeScriptClass(sources, entry, className, capturedConsole);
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

function writePythonModules(pyodide: PyodideAPI, sources: SourceFiles, entry: string) {
  const { FS } = pyodide;
  FS.mkdirTree(pythonModulesDir);
  for (const name of FS.readdir(pythonModulesDir) as string[]) {
    if (name.endsWith(".py")) FS.unlink(`${pythonModulesDir}/${name}`);
  }
  const modules = Object.keys(sources).filter((name) => name !== entry);
  for (const name of modules) FS.writeFile(`${pythonModulesDir}/${name}`, sources[name] ?? "");
  pyodide.runPython(
    [
      "import importlib, sys",
      "sys.dont_write_bytecode = True",
      `if ${JSON.stringify(pythonModulesDir)} not in sys.path: sys.path.insert(0, ${JSON.stringify(pythonModulesDir)})`,
      `for name in ${JSON.stringify(modules.map((name) => name.replace(/\.py$/, "")))}: sys.modules.pop(name, None)`,
      "importlib.invalidate_caches()"
    ].join("\n"),
    { filename: "<grindstone>" }
  );
}

export function runPythonProblem(pyodide: PyodideAPI, problem: Problem, level: number, code: string | SourceFiles): ProblemRunResult {
  const { className } = problem;
  const { entry, sources, multiFile } = sourcesFor(problem, "python", code);
  const namespace = pyodide.globals.get("dict")();
  const output: string[] = [];
  const instances: PyProxy[] = [];
  const describe = (error: unknown) => {
    const summary = pythonErrorIn(errorMessage(error), Object.keys(sources));
    if (multiFile) return summary;
    const { message, line } = summary;
    return { message, line }
  }
  pyodide.setStdout({ batched: (line) => output.push(line) });

  try {
    try {
      writePythonModules(pyodide, sources, entry);
      pyodide.runPython(sources[entry] ?? "", { globals: namespace, filename: entry });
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
