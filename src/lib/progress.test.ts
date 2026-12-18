import { describe, expect, it } from "vitest";

import { emptyProgress, withRun } from "@/lib/helpers";
import { parseProgress } from "@/lib/progress";

describe("parseProgress", () => {
  it("reads back what withRun produces", () => {
    const progress = withRun(emptyProgress(), { drillId: "loop-a", language: "typescript", passed: true, counted: true, at: new Date(2026, 11, 16) });
    expect(parseProgress(JSON.stringify(progress))).toEqual(progress);
  });

  it.each([null, "", "{", "[]", "{\"version\":2,\"drills\":{},\"days\":{},\"last\":null}"])("falls back to empty progress for %j", (raw) => {
    expect(parseProgress(raw)).toEqual(emptyProgress());
  });
});
