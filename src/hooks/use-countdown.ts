import { useCallback, useEffect, useState } from "react";

export function useCountdown(totalMs: number, { ready, stopped }: { ready: boolean; stopped: boolean }) {
  const [clock, setClock] = useState<{ startedAt: number; now: number } | null>(null);
  const remainingMs = clock ? Math.max(0, clock.startedAt + totalMs - clock.now) : null;

  const sync = useCallback(() => {
    const now = Date.now();
    setClock((current) => ({ startedAt: current?.startedAt ?? now, now }));
  }, []);

  useEffect(() => {
    if (stopped || remainingMs === 0 || (!clock && !ready)) return;
    const timer = setTimeout(sync, remainingMs === null ? 0 : remainingMs % 1000 || 1000);
    return () => clearTimeout(timer);
  }, [clock, ready, remainingMs, stopped, sync]);

  return { startedAt: clock?.startedAt ?? null, remainingMs, sync }
}
