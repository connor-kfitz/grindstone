import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { drillsDir, loadDrills, parseDrill, pathErrors } from "@/lib/drills";
import type { DrillFile } from "@/types/drill.types";

const sample = fs.readFileSync(path.join(drillsDir, "for-loop-range.json"), "utf8");
const varied = fs.readFileSync(path.join(drillsDir, "loop-count-down.json"), "utf8");

function withChange(change: (drill: Record<string, unknown>) => void, raw = sample): string {
  const drill = JSON.parse(raw) as Record<string, unknown>;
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

  it("rejects a step that isn't a positive whole number", () => {
    expect(() => parseDrill("for-loop-range.json", withChange((drill) => (drill.step = 0)))).toThrow(/step/);
    expect(() => parseDrill("for-loop-range.json", withChange((drill) => (drill.step = 1.5)))).toThrow(/step/);
  });

  it("rejects a file name that doesn't match the id", () => {
    expect(() => parseDrill("other.json", sample)).toThrow(/must match the drill id/);
  });
});

describe("parseDrill with variations", () => {
  const parse = (change: (drill: DrillFile) => void) => () => parseDrill("loop-count-down.json", withChange((drill) => change(drill as DrillFile), varied));

  it("fills in the original and every variation", () => {
    const drill = parseDrill("loop-count-down.json", varied);
    expect(drill.variations).toHaveLength(6);
    expect(drill.variations[0]).toMatchObject({ variation: "", prompt: drill.prompt, tests: drill.tests });
    expect(JSON.stringify(drill)).not.toContain("{{");
  });

  it("rejects variations without parameters, and parameters without variations", () => {
    expect(parse((drill) => delete drill.parameters)).toThrow(/declared together/);
    expect(parse((drill) => delete drill.variations)).toThrow(/declared together/);
  });

  it("rejects a placeholder that isn't declared", () => {
    expect(parse((drill) => (drill.prompt += " {{size}}"))).toThrow(/\{\{size\}\} isn't a declared parameter/);
  });

  it("rejects a variation with the wrong parameters or number of results", () => {
    expect(parse((drill) => (drill.variations = [{ parameters: { last: 0 }, expected: [1, 2, 3, 4] }]))).toThrow(/variation 1: parameters must be last, step, stop \(found last\)/);
    expect(parse((drill) => (drill.variations = [{ parameters: { last: 0, step: 1, stop: -1 }, expected: [1] }]))).toThrow(/1 for 4/);
  });

  it("rejects variations the user or the tests can't tell apart", () => {
    const original = { last: 1, step: 1, stop: 0 }
    expect(parse((drill) => (drill.variations = [{ parameters: original, expected: [1, 2, 3, 4] }]))).toThrow(/same prompt/);
    expect(parse((drill) => (drill.variations = [{ parameters: { ...original, step: 2 }, expected: drill.tests.map((test) => test.expected) }]))).toThrow(/same results/);
  });

  it("rejects a function name that isn't valid once filled in", () => {
    expect(parse((drill) => (drill.languages.python.functionName = "count_{{stop}}"))).toThrow(/"count_-1" isn't a valid name/);
  });
});

describe("pathErrors", () => {
  it("accepts steps 1 to N in each topic", () => {
    expect(pathErrors([{ id: "a", topic: "loops", step: 2 }, { id: "b", topic: "loops", step: 1 }, { id: "c", topic: "strings", step: 1 }])).toEqual([]);
  });

  it("reports a gap or a repeated step", () => {
    expect(pathErrors([{ id: "a", topic: "loops", step: 1 }, { id: "b", topic: "loops", step: 3 }])).toEqual(["loops: steps must run 1 to 2 with no gaps or repeats (found 1, 3)"]);
    expect(pathErrors([{ id: "a", topic: "loops", step: 1 }, { id: "b", topic: "loops", step: 1 }])).toHaveLength(1);
  });
});

describe("loadDrills", () => {
  it("loads every drill in the repo in path order", () => {
    const drills = loadDrills();
    expect(drills.length).toBeGreaterThan(0);
    expect(drills[0]).toMatchObject({ topic: "loops", step: 1 });
  });
});
