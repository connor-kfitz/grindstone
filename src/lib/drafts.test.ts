import { beforeEach, describe, expect, it, vi } from "vitest";

import { draftStorageKey, readDraft, readVariation, restoreDraft, startFresh, writeDraft } from "@/lib/drafts";
import { loadDrills } from "@/lib/drills";
import { withVariation } from "@/lib/helpers";

const drills = loadDrills();

function requireDrill(id: string) {
  const drill = drills.find((candidate) => candidate.id === id);
  if (!drill) throw new Error(`Drill ${id} not found`);
  return drill;
}

const varied = requireDrill("loop-count-down");
const fixed = requireDrill("for-loop-range");
const second = varied.variations[1]?.variation ?? "";

beforeEach(() => {
  const items = new Map<string, string>();
  vi.stubGlobal("window", Object.assign(new EventTarget(), {
    localStorage: {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
      removeItem: (key: string) => items.delete(key)
    }
  }));
});

describe("drafts of a drill's variations", () => {
  it("keeps drafts saved before variations existed on the original", () => {
    window.localStorage.setItem("grindstone:draft:loop-count-down:python", "old code");
    expect(withVariation(varied, readVariation(varied.id)).prompt).toBe(varied.prompt);
    expect(readDraft(varied.id, "python", varied.variation)).toBe("old code");
  });

  it("gives each variation its own draft", () => {
    writeDraft(varied.id, "python", "original code");
    writeDraft(varied.id, "python", "second code", second);
    expect(readDraft(varied.id, "python")).toBe("original code");
    expect(readDraft(varied.id, "python", second)).toBe("second code");
  });
});

describe("startFresh", () => {
  it("moves to the next variation with no draft, and can be undone", () => {
    writeDraft(varied.id, "python", "original code");
    writeDraft(varied.id, "python", "earlier attempt", second);
    const undo = startFresh(varied, "python");
    expect(readVariation(varied.id)).toBe(second);
    expect(readDraft(varied.id, "python", second)).toBeNull();
    expect(undo).toEqual({ language: "python", shownIn: second, variation: "", code: "original code" });
    if (undo) restoreDraft(varied.id, undo);
    expect(readVariation(varied.id)).toBe("");
    expect(readDraft(varied.id, "python")).toBe("original code");
  });

  it("comes back to the original after every variation", () => {
    const seen = varied.variations.map(() => {
      startFresh(varied, "python");
      return readVariation(varied.id);
    });
    expect(new Set(seen).size).toBe(varied.variations.length);
    expect(seen.at(-1)).toBe("");
  });

  it("treats a saved variation that no longer exists as the original", () => {
    window.localStorage.setItem("grindstone:variation:loop-count-down", "gone");
    startFresh(varied, "python");
    expect(readVariation(varied.id)).toBe(second);
  });

  it("only sets the draft aside when the drill has no variations", () => {
    expect(startFresh(fixed, "python")).toBeNull();
    window.localStorage.setItem(draftStorageKey(fixed.id, "python"), "my code");
    expect(startFresh(fixed, "python")).toEqual({ language: "python", shownIn: "", variation: "", code: "my code" });
    expect(readDraft(fixed.id, "python")).toBeNull();
  });
});
