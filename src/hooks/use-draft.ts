import { useCallback, useMemo, useSyncExternalStore } from "react";

import { readDraft, subscribeToDrafts, writeDraft } from "@/lib/drafts";
import type { DraftFile, SourceFiles } from "@/types/problem.types";
import type { DrillLanguageId } from "@/types/runner.types";

export function useDraft(drillId: string, language: DrillLanguageId, starter: string) {
  const code = useSyncExternalStore(subscribeToDrafts, () => readDraft(drillId, language) ?? starter, () => starter);
  const setCode = useCallback((next: string) => {
    writeDraft(drillId, language, next === starter ? null : next);
  }, [drillId, language, starter]);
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
