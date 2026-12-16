import type { z } from "zod";

import type { drillSchema, drillTestSchema, languageSchema } from "@/lib/drills";

export type Drill = z.infer<typeof drillSchema>;

export type DrillTest = z.infer<typeof drillTestSchema>;

export type DrillLanguage = z.infer<typeof languageSchema>;
