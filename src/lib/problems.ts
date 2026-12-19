import fs from "node:fs";
import path from "node:path";

import { z } from "zod";

import type { Problem } from "@/types/problem.types";

export const problemsDir = path.join(process.cwd(), "problems");

const methodName = z.string().regex(/^[a-z][A-Za-z0-9]*$/, "method and parameter names must be camelCase");

export const problemStepSchema = z.strictObject({
  call: methodName,
  args: z.array(z.json()),
  expected: z.json()
});

export const problemTestSchema = z.strictObject({
  label: z.string().min(1),
  steps: z.array(problemStepSchema).min(1)
});

export const problemMethodSchema = z.strictObject({
  name: methodName,
  params: z.array(methodName),
  description: z.string().min(1)
});

export const problemLevelSchema = z.strictObject({
  title: z.string().min(1),
  prompt: z.string().min(1),
  methods: z.array(problemMethodSchema),
  tests: z.array(problemTestSchema).min(1)
});

export const problemLanguageSchema = z.strictObject({
  starter: z.string().min(1),
  solution: z.string().min(1)
});

export const problemSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "id must be kebab-case"),
  title: z.string().min(1),
  summary: z.string().min(1),
  difficulty: z.enum(["easy", "medium", "hard"]),
  className: z.string().regex(/^[A-Z][A-Za-z0-9]*$/, "className must be PascalCase"),
  tags: z.array(z.string().min(1)).min(1),
  languages: z.strictObject({
    python: problemLanguageSchema,
    typescript: problemLanguageSchema
  }),
  levels: z.array(problemLevelSchema).min(2).max(4)
});

export function methodErrors(problem: Problem): string[] {
  const known = new Set<string>();
  return problem.levels.flatMap((level, index) => {
    const errors: string[] = [];
    for (const method of level.methods) {
      if (known.has(method.name)) errors.push(`level ${index + 1}: ${method.name} is already described by an earlier level`);
      known.add(method.name);
    }
    for (const test of level.tests) {
      for (const step of test.steps) {
        const method = [...problem.levels.slice(0, index + 1)].flatMap((earlier) => earlier.methods).find((candidate) => candidate.name === step.call);
        if (!method) errors.push(`level ${index + 1}, "${test.label}": ${step.call} isn't described in this level or an earlier one`);
        else if (method.params.length !== step.args.length) errors.push(`level ${index + 1}, "${test.label}": ${step.call} takes ${method.params.length} argument(s), got ${step.args.length}`);
      }
    }
    return errors;
  });
}

export function parseProblem(file: string, raw: string): Problem {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (error) {
    throw new Error(`${file}: invalid JSON (${(error as Error).message})`, { cause: error });
  }

  const result = problemSchema.safeParse(json);
  if (!result.success) {
    throw new Error(`${file}: ${z.prettifyError(result.error)}`);
  }

  const expectedFile = `${result.data.id}.json`;
  if (file !== expectedFile) {
    throw new Error(`${file}: file name must match the problem id (${expectedFile})`);
  }

  const errors = methodErrors(result.data);
  if (errors.length > 0) {
    throw new Error(`${file}: ${errors.join("\n")}`);
  }

  return result.data;
}

export function loadProblems(): Problem[] {
  const files = fs.readdirSync(problemsDir).filter((file) => file.endsWith(".json")).sort();
  const errors: string[] = [];
  const problems: Problem[] = [];

  for (const file of files) {
    try {
      problems.push(parseProblem(file, fs.readFileSync(path.join(problemsDir, file), "utf8")));
    } catch (error) {
      errors.push((error as Error).message);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Invalid problem files:\n\n${errors.join("\n\n")}`);
  }

  return problems;
}
