import { describe, expect, it } from "vitest";

import { errorMessage, isJsonEqual } from "@/lib/helpers";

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
