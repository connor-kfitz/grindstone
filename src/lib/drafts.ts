import { nextVariation, withVariation } from "@/lib/helpers";
import type { Drill } from "@/types/drill.types";
import type { DraftUndo } from "@/types/progress.types";
import type { DrillLanguageId } from "@/types/runner.types";

const changeEvent = "grindstone:draft-change";

export function draftStorageKey(drillId: string, language: DrillLanguageId, variation = "") {
  return `grindstone:draft:${drillId}:${language}${variation && `:${variation}`}`;
}

export function variationStorageKey(drillId: string) {
  return `grindstone:variation:${drillId}`;
}

function readItem(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeItem(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(changeEvent));
}

export function readDraft(drillId: string, language: DrillLanguageId, variation?: string) {
  return readItem(draftStorageKey(drillId, language, variation));
}

export function writeDraft(drillId: string, language: DrillLanguageId, code: string | null, variation?: string) {
  writeItem(draftStorageKey(drillId, language, variation), code);
}

export function readVariation(drillId: string) {
  return readItem(variationStorageKey(drillId)) ?? "";
}

export function startFresh(drill: Drill, language: DrillLanguageId): DraftUndo | null {
  const { variation } = withVariation(drill, readVariation(drill.id));
  const shownIn = nextVariation({ ...drill, variation });
  const code = readDraft(drill.id, language, variation);
  writeDraft(drill.id, language, null, shownIn);
  writeItem(variationStorageKey(drill.id), shownIn || null);
  return code === null && shownIn === variation ? null : { language, shownIn, variation, code }
}

export function restoreDraft(drillId: string, { language, variation, code }: DraftUndo) {
  writeDraft(drillId, language, code, variation);
  writeItem(variationStorageKey(drillId), variation || null);
}

export function subscribeToDrafts(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key?.startsWith("grindstone:draft:") || event.key?.startsWith("grindstone:variation:")) onChange();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(changeEvent, onChange);
  }
}
