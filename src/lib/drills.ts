import fs from "node:fs";
import path from "node:path";

import { z } from "zod";

import { drillTopics, expandDrill, inPathOrder, languageIds } from "@/lib/helpers";
import type { Drill, DrillFile } from "@/types/drill.types";

export const drillsDir = path.join(process.cwd(), "drills");

export const languageSchema = z.strictObject({
  functionName: z.string().min(1),
  starter: z.string().min(1),
  solution: z.string().min(1),
  check: z.string().min(1).optional()
});

export const drillTestSchema = z.strictObject({
  args: z.array(z.json()),
  expected: z.json(),
  label: z.string().min(1).optional()
});

export const drillTopicSchema = z.enum(["loops", "conditionals", "collections", "strings", "classes"]);

const parametersSchema = z.record(z.string().regex(/^\w+$/), z.union([z.string().min(1), z.number()]));

export const drillSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "id must be kebab-case"),
  title: z.string().min(1),
  prompt: z.string().min(1),
  difficulty: z.enum(["easy", "medium", "hard"]),
  topic: drillTopicSchema,
  step: z.int().positive(),
  tags: z.array(z.string().min(1)).min(1),
  parameters: parametersSchema.optional(),
  languages: z.strictObject({
    python: languageSchema,
    typescript: languageSchema
  }),
  tests: z.array(drillTestSchema).min(1),
  variations: z.array(z.strictObject({ parameters: parametersSchema, expected: z.array(z.json()) })).min(1).optional()
});

function repeats(values: unknown[]) {
  return new Set(values.map((value) => JSON.stringify(value))).size < values.length;
}

export function variationErrors(file: DrillFile, drill: Drill): string[] {
  const names = Object.keys(file.parameters ?? {}).sort().join(", ");
  const shown = drill.variations.length > 0 ? drill.variations : [drill];
  const errors = shown.flatMap(({ languages }) => languageIds.map((language) => languages[language].functionName))
    .filter((name) => !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name))
    .map((name) => `functionName "${name}" isn't a valid name`);

  if (Boolean(file.parameters) !== Boolean(file.variations)) errors.push("parameters and variations must be declared together");
  if (!file.parameters || !file.variations) return errors;

  file.variations.forEach(({ parameters, expected }, index) => {
    const found = Object.keys(parameters).sort().join(", ");
    if (found !== names) errors.push(`variation ${index + 1}: parameters must be ${names} (found ${found})`);
    if (expected.length !== file.tests.length) errors.push(`variation ${index + 1}: expected needs one value per test (${expected.length} for ${file.tests.length})`);
  });
  const unknown = JSON.stringify(shown).match(/\{\{\w+\}\}/);
  if (unknown) errors.push(`${unknown[0]} isn't a declared parameter`);
  if (repeats(shown.map((entry) => entry.variation))) errors.push("two variations have the same parameters");
  if (repeats(shown.map((entry) => entry.prompt))) errors.push("two variations have the same prompt, so the user can't tell them apart");
  if (repeats(shown.map((entry) => entry.tests.map((test) => test.expected)))) errors.push("two variations expect the same results, so code for one would pass the other");
  return errors;
}

export function parseDrill(file: string, raw: string): Drill {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (error) {
    throw new Error(`${file}: invalid JSON (${(error as Error).message})`, { cause: error });
  }

  const result = drillSchema.safeParse(json);
  if (!result.success) {
    throw new Error(`${file}: ${z.prettifyError(result.error)}`);
  }

  const expectedFile = `${result.data.id}.json`;
  if (file !== expectedFile) {
    throw new Error(`${file}: file name must match the drill id (${expectedFile})`);
  }

  const drill = expandDrill(result.data);
  const errors = variationErrors(result.data, drill);
  if (errors.length > 0) {
    throw new Error(`${file}: ${errors.join("; ")}`);
  }

  return drill;
}

export function pathErrors(drills: Pick<Drill, "id" | "topic" | "step">[]): string[] {
  return drillTopics.flatMap(({ topic }) => {
    const steps = drills.filter((drill) => drill.topic === topic).map((drill) => drill.step).sort((left, right) => left - right);
    const expected = steps.map((_, index) => index + 1);
    if (steps.every((step, index) => step === expected[index])) return [];
    return [`${topic}: steps must run 1 to ${steps.length} with no gaps or repeats (found ${steps.join(", ")})`];
  });
}

export function loadDrills(): Drill[] {
  const files = fs.readdirSync(path.join(process.cwd(), "drills")).filter((file) => file.endsWith(".json")).sort();
  const errors: string[] = [];
  const drills: Drill[] = [];

  for (const file of files) {
    try {
      drills.push(parseDrill(file, fs.readFileSync(path.join(process.cwd(), "drills", file), "utf8")));
    } catch (error) {
      errors.push((error as Error).message);
    }
  }

  errors.push(...pathErrors(drills));
  if (errors.length > 0) {
    throw new Error(`Invalid drill files:\n\n${errors.join("\n\n")}`);
  }

  return inPathOrder(drills);
}
