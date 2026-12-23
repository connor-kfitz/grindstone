import { useCallback, useMemo, useSyncExternalStore } from "react";

import { readDraft, readVariation, subscribeToDrafts, writeDraft } from "@/lib/drafts";
import { withVariation } from "@/lib/helpers";
import type { Drill } from "@/types/drill.types";
import type { DraftFile, SourceFiles } from "@/types/problem.types";
import type { DrillLanguageId } from "@/types/runner.types";

export function useDrillVariation(drill: Drill) {
  const variation = useSyncExternalStore(subscribeToDrafts, () => readVariation(drill.id), () => "");
  return useMemo(() => withVariation(drill, variation), [drill, variation]);
}

export function useDraft(drillId: string, language: DrillLanguageId, starter: string, variation: string) {
  const code = useSyncExternalStore(subscribeToDrafts, () => readDraft(drillId, language, variation) ?? starter, () => starter);
  const setCode = useCallback((next: string) => {
    writeDraft(drillId, language, next === starter ? null : next, variation);
  }, [drillId, language, starter, variation]);
  return [code, setCode] as const;
}

export function useFileDrafts(files: DraftFile[], language: DrillLanguageId) {
  const starters = useMemo(() => JSON.stringify(Object.fromEntries(files.map((file) => [file.name, file.starter]))), [files]);
  const snapshot = useSyncExternalStore(
    subscribeToDrafts,
    () => JSON.stringify(Object.fromEntries(files.map((file) => [file.name, readDraft(file.draftId, language) ?? file.starter]))),
    () => starters
  );
  const codes = useMemo(() => JSON.parse(snapshot) as SourceFiles, [snapshot]);
  const setFiles = useCallback((next: SourceFiles) => {
    for (const file of files) {
      const code = next[file.name];
      if (code !== undefined) writeDraft(file.draftId, language, code === file.starter ? null : code);
    }
  }, [files, language]);
  return [codes, setFiles] as const;
}
