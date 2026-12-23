import { describe, expect, it } from "vitest";

import { loadDrills } from "@/lib/drills";
import { clockTime, emptyProgress, flashDrills, flashSessionSize, inPathOrder, withFlashResult, withOtherVariation, withRun, withVariation } from "@/lib/helpers";
import { parseProgress } from "@/lib/progress";
import type { ProgressData, RunRecord } from "@/types/progress.types";

const drills = loadDrills();
const day = (iso: string) => new Date(`${iso}T12:00:00`);
const today = day("2026-12-22");

function requireDrill(id: string) {
  const found = drills.find((drill) => drill.id === id);
  if (!found) throw new Error(`Drill ${id} not found`);
  return found;
}

function run(drillId: string, passed: boolean, date: string): RunRecord {
  return { drillId, language: "typescript", passed, counted: true, at: day(date) }
}

function idsFor(progress: ProgressData, language: "python" | "typescript" = "typescript") {
  return flashDrills(drills, progress, language, today).map((drill) => drill.id);
}

describe("flashDrills", () => {
  const pathIds = inPathOrder(drills).map((drill) => drill.id);

  it("gives a new user the first drills of the path", () => {
    expect(idsFor(emptyProgress())).toEqual(pathIds.slice(0, flashSessionSize));
  });

  it("puts due reviews first, oldest first, then solved drills by last run, then unsolved ones", () => {
    const progress = [
      run("dict-invert", false, "2026-12-20"),
      run("list-chunk", false, "2026-12-18"),
      run("string-palindrome", true, "2026-12-21"),
      run("string-first-last", true, "2026-12-19"),
      run("class-stack", false, "2026-12-22")
    ].reduce<ProgressData>(withRun, emptyProgress());
    expect(idsFor(progress)).toEqual(["list-chunk", "dict-invert", "string-first-last", "string-palindrome", pathIds[0]]);
    expect(idsFor(progress, "python")).toEqual(pathIds.slice(0, flashSessionSize));
  });

  it("never repeats a drill that is both solved and due", () => {
    const progress = [run("list-chunk", true, "2026-12-17"), run("list-chunk", false, "2026-12-18")].reduce<ProgressData>(withRun, emptyProgress());
    expect(idsFor(progress).filter((id) => id === "list-chunk")).toEqual(["list-chunk"]);
  });
});

describe("withOtherVariation", () => {
  const drill = requireDrill("loop-count-down");
  const names = drill.variations.map((entry) => entry.variation);

  it("reaches every variation except the one the drill page shows", () => {
    for (const shown of names) {
      const picked = [0, 0.25, 0.5, 0.75, 0.999].map((random) => withOtherVariation(drill, shown, random).variation);
      expect(picked).not.toContain(shown);
    }
    expect(withOtherVariation(drill, "gone", 0).variation).toBe(names[1]);
  });

  it("leaves a drill without variations as it is", () => {
    const plain = requireDrill("for-loop-range");
    expect(withOtherVariation(plain, "", 0.5)).toEqual(withVariation(plain, ""));
  });
});

describe("withFlashResult", () => {
  const result = { drillId: "dict-invert", language: "typescript" as const, passed: false, attempted: true, at: today }

  it("counts a pass like a normal run but keeps the place in the path", () => {
    const before = withRun(emptyProgress(), run("list-chunk", true, "2026-12-21"));
    const after = withFlashResult(before, { ...result, passed: true });
    expect(after.drills["dict-invert"]?.typescript).toMatchObject({ attempts: 1, passed: true });
    expect(after.days["2026-12-22"]).toBe(1);
    expect(after.reviews).toEqual({});
    expect(after.last).toEqual(before.last);
  });

  it("moves a due review on when it passes and starts it over when time runs out", () => {
    const due = withRun(emptyProgress(), run("dict-invert", false, "2026-12-20"));
    expect(withFlashResult(due, { ...result, passed: true }).reviews["dict-invert"]?.typescript).toMatchObject({ step: 1, due: "2026-12-25" });
    expect(withFlashResult(due, result).reviews["dict-invert"]?.typescript).toMatchObject({ step: 0, due: "2026-12-23" });
  });

  it("schedules a review for an untouched starter without counting an attempt or a day", () => {
    const after = withFlashResult(emptyProgress(), { ...result, attempted: false });
    expect(after).toEqual({ ...emptyProgress(), reviews: { "dict-invert": { typescript: { step: 0, due: "2026-12-23", reviewedOn: "2026-12-22" } } } });
    expect(parseProgress(JSON.stringify(after))).toEqual(after);
  });
});

describe("clockTime", () => {
  it("writes seconds as minutes and seconds", () => {
    expect([60, 59, 9, 0].map(clockTime)).toEqual(["1:00", "0:59", "0:09", "0:00"]);
  });
});
