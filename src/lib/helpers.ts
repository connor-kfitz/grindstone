import type { DrillRunResult, JsonValue } from "@/types/runner.types";

export function formatCall(functionName: string, args: JsonValue[]) {
  return `${functionName}(${args.map((arg) => JSON.stringify(arg)).join(", ")})`;
}

export function insertIndent(text: string, selectionStart: number, selectionEnd: number, indent: string) {
  return { text: text.slice(0, selectionStart) + indent + text.slice(selectionEnd), cursor: selectionStart + indent.length }
}

export function resultSummary({ outcomes }: DrillRunResult) {
  const passed = outcomes.filter((outcome) => outcome.passed).length;
  if (passed === outcomes.length) return `All ${outcomes.length} tests passed`;
  return `${passed} of ${outcomes.length} tests passed`;
}

export function isJsonEqual(left: JsonValue, right: JsonValue): boolean {
  if (left === right) return true;
  if (typeof left !== "object" || typeof right !== "object" || left === null || right === null) return false;

  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false;
    return left.every((item, index) => isJsonEqual(item, right[index] ?? null));
  }

  const leftKeys = Object.keys(left);
  if (leftKeys.length !== Object.keys(right).length) return false;
  return leftKeys.every((key) => key in right && isJsonEqual(left[key] ?? null, right[key] ?? null));
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
