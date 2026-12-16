import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { drillsDir, loadDrills, parseDrill } from "@/lib/drills";

const sample = fs.readFileSync(path.join(drillsDir, "for-loop-range.json"), "utf8");

function withChange(change: (drill: Record<string, unknown>) => void): string {
  const drill = JSON.parse(sample) as Record<string, unknown>;
  change(drill);
  return JSON.stringify(drill);
}

describe("parseDrill", () => {
  it("accepts a valid drill", () => {
    expect(parseDrill("for-loop-range.json", sample).id).toBe("for-loop-range");
  });

  it("rejects invalid JSON", () => {
    expect(() => parseDrill("bad.json", "{")).toThrow(/invalid JSON/);
  });

  it("rejects a missing field", () => {
    const raw = withChange((drill) => delete drill.tests);
    expect(() => parseDrill("for-loop-range.json", raw)).toThrow(/tests/);
  });

  it("rejects an unknown field", () => {
    const raw = withChange((drill) => (drill.difficultyy = "easy"));
    expect(() => parseDrill("for-loop-range.json", raw)).toThrow(/difficultyy/);
  });

  it("rejects a drill missing one language", () => {
    const raw = withChange((drill) => (drill.languages = { python: (drill.languages as Record<string, unknown>).python }));
    expect(() => parseDrill("for-loop-range.json", raw)).toThrow(/typescript/);
  });

  it("rejects a file name that doesn't match the id", () => {
    expect(() => parseDrill("other.json", sample)).toThrow(/must match the drill id/);
  });
});

describe("loadDrills", () => {
  it("loads every drill in the repo", () => {
    expect(loadDrills().length).toBeGreaterThan(0);
  });
});
