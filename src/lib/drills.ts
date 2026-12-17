import fs from "node:fs";
import path from "node:path";

import { z } from "zod";

import type { Drill } from "@/types/drill.types";

export const drillsDir = path.join(process.cwd(), "drills");

export const languageSchema = z.strictObject({
  functionName: z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/),
  starter: z.string().min(1),
  solution: z.string().min(1)
});

export const drillTestSchema = z.strictObject({
  args: z.array(z.json()),
  expected: z.json()
});

export const drillTopicSchema = z.enum(["loops", "conditionals", "collections", "strings", "classes"]);

export const drillSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "id must be kebab-case"),
  title: z.string().min(1),
  prompt: z.string().min(1),
  difficulty: z.enum(["easy", "medium", "hard"]),
  topic: drillTopicSchema,
  tags: z.array(z.string().min(1)).min(1),
  languages: z.strictObject({
    python: languageSchema,
    typescript: languageSchema
  }),
  tests: z.array(drillTestSchema).min(1)
});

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

  return result.data;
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

  if (errors.length > 0) {
    throw new Error(`Invalid drill files:\n\n${errors.join("\n\n")}`);
  }

  return drills;
}
