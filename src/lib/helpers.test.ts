import { describe, expect, it } from "vitest";

import { errorMessage, formatCall, insertIndent, isJsonEqual, resultSummary } from "@/lib/helpers";

describe("insertIndent", () => {
  it("inserts the indent at the cursor and moves the cursor past it", () => {
    expect(insertIndent("ab", 1, 1, "    ")).toEqual({ text: "a    b", cursor: 5 });
  });

  it("replaces a selection with the indent", () => {
    expect(insertIndent("abcd", 1, 3, "  ")).toEqual({ text: "a  d", cursor: 3 });
  });
});

describe("formatCall", () => {
  it("renders a call with JSON arguments", () => {
    expect(formatCall("sumRange", [0, 5, 1])).toBe("sumRange(0, 5, 1)");
    expect(formatCall("join", [["a", "b"], "-"])).toBe("join([\"a\",\"b\"], \"-\")");
    expect(formatCall("noArgs", [])).toBe("noArgs()");
  });
});

describe("resultSummary", () => {
  const outcome = (passed: boolean) => ({ args: [], expected: 1, passed });

  it("counts passing tests", () => {
    expect(resultSummary({ language: "python", passed: true, outcomes: [outcome(true), outcome(true)] })).toBe("All 2 tests passed");
    expect(resultSummary({ language: "python", passed: false, outcomes: [outcome(true), outcome(false), outcome(false)] })).toBe("1 of 3 tests passed");
  });
});

describe("isJsonEqual", () => {
  it.each([
    [1, 1],
    ["a", "a"],
    [null, null],
    [[1, [2, 3]], [1, [2, 3]]],
    [{ a: 1, b: [true] }, { b: [true], a: 1 }]
  ])("treats %j and %j as equal", (left, right) => {
    expect(isJsonEqual(left, right)).toBe(true);
  });

  it.each([
    [1, "1"],
    [null, 0],
    [[1, 2], [2, 1]],
    [[1], [1, 2]],
    [{ a: 1 }, { a: 1, b: 2 }],
    [{ a: null }, { b: null }],
    [[], {}]
  ])("treats %j and %j as different", (left, right) => {
    expect(isJsonEqual(left, right)).toBe(false);
  });
});

describe("errorMessage", () => {
  it("reads Error messages and stringifies anything else", () => {
    expect(errorMessage(new Error("boom"))).toBe("boom");
    expect(errorMessage("plain")).toBe("plain");
  });
});
