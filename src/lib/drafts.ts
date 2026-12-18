import type { DrillLanguageId } from "@/types/runner.types";

const changeEvent = "grindstone:draft-change";

export function draftStorageKey(drillId: string, language: DrillLanguageId) {
  return `grindstone:draft:${drillId}:${language}`;
}

export function readDraft(drillId: string, language: DrillLanguageId): string | null {
  try {
    return window.localStorage.getItem(draftStorageKey(drillId, language));
  } catch {
    return null;
  }
}

export function writeDraft(drillId: string, language: DrillLanguageId, code: string | null) {
  try {
    const key = draftStorageKey(drillId, language);
    if (code === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, code);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(changeEvent));
}

export function subscribeToDrafts(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key?.startsWith("grindstone:draft:")) onChange();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(changeEvent, onChange);
  }
}
