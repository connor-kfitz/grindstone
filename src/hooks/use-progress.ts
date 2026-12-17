import { useSyncExternalStore } from "react";

import { dateKey } from "@/lib/helpers";
import { readProgress, serverProgress, subscribeToProgress } from "@/lib/progress";

function subscribeToNothing() {
  return () => undefined;
}

export function useProgress() {
  return useSyncExternalStore(subscribeToProgress, readProgress, () => serverProgress);
}

export function useToday() {
  const key = useSyncExternalStore(subscribeToNothing, () => dateKey(new Date()), () => null);
  return key ? new Date(`${key}T12:00:00`) : null;
}
