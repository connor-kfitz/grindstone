import { useCallback, useSyncExternalStore } from "react";

import { readDraft, subscribeToDrafts, writeDraft } from "@/lib/drafts";
import type { DrillLanguageId } from "@/types/runner.types";

export function useDraft(drillId: string, language: DrillLanguageId, starter: string) {
  const code = useSyncExternalStore(subscribeToDrafts, () => readDraft(drillId, language) ?? starter, () => starter);
  const setCode = useCallback((next: string) => {
    writeDraft(drillId, language, next === starter ? null : next);
  }, [drillId, language, starter]);
  return [code, setCode] as const;
}
