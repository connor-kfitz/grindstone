import { TimerIcon } from "lucide-react";

import { clockTime, flashSeconds } from "@/lib/helpers";

const lowSeconds = 10;

export function FlashClock({ seconds, note, stopped }: { seconds: number; note: string; stopped: boolean }) {
  const low = !stopped && seconds <= lowSeconds;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{note}</p>
        <p className={`flex items-center gap-1.5 text-2xl font-semibold tabular-nums ${low ? "text-destructive" : ""}`}>
          <TimerIcon aria-hidden className="size-5"/>
          <span role="timer" aria-label="Time left">{clockTime(seconds)}</span>
        </p>
      </div>
      <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full transition-[width] duration-1000 ease-linear motion-reduce:transition-none ${low ? "bg-destructive" : "bg-brand"}`}
          style={{ width: `${(seconds / flashSeconds) * 100}%` }}
        />
      </div>
    </div>
  );
}
