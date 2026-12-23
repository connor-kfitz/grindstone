import { describe, expect, it } from "vitest";

import { emptyProgress, withRun } from "@/lib/helpers";
import { parseProgress } from "@/lib/progress";

describe("parseProgress", () => {
  it("reads back what withRun produces", () => {
    const progress = withRun(emptyProgress(), { drillId: "loop-a", language: "typescript", passed: true, counted: true, at: new Date(2026, 11, 16) });
    expect(parseProgress(JSON.stringify(progress))).toEqual(progress);
  });

  it("reads back a scheduled review", () => {
    const progress = withRun(emptyProgress(), { drillId: "loop-a", language: "typescript", passed: false, counted: true, at: new Date(2026, 11, 16) });
    expect(parseProgress(JSON.stringify(progress)).reviews).toEqual({ "loop-a": { typescript: { step: 0, due: "2026-12-17", reviewedOn: "2026-12-16" } } });
  });

  it("keeps history saved before reviews existed", () => {
    const saved = {
      version: 1,
      drills: { "loop-a": { python: { attempts: 3, passed: true, lastRunAt: "2026-12-16T12:00:00.000Z" } } },
      problems: { "bank-system": { python: { attempts: 1, level: 2, lastRunAt: "2026-12-16T12:00:00.000Z" } } },
      days: { "2026-12-16": 4 },
      last: { drillId: "loop-a", language: "python" }
    }
    expect(parseProgress(JSON.stringify(saved))).toEqual({ ...saved, reviews: {} });
  });

  it.each([null, "", "{", "[]", "{\"version\":2,\"drills\":{},\"days\":{},\"last\":null}"])("falls back to empty progress for %j", (raw) => {
    expect(parseProgress(raw)).toEqual(emptyProgress());
  });
});
