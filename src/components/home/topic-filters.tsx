import { TopicIcon } from "@/components/home/topic-icon";
import { Toggle } from "@/components/ui/toggle";
import type { DrillTopic } from "@/types/drill.types";
import type { TopicSummary } from "@/types/progress.types";

export function TopicFilters({ summaries, selected, onSelect }: { summaries: TopicSummary[]; selected: DrillTopic | null; onSelect: (topic: DrillTopic | null) => void }) {
  return (
    <section aria-labelledby="topics-heading" className="flex flex-col gap-3">
      <h2 id="topics-heading" className="text-lg font-semibold tracking-tight">Topics</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {summaries.map((summary) => (
          <Toggle
            key={summary.topic}
            variant="outline"
            data-topic={summary.topic}
            aria-label={`${summary.label}: ${summary.solved} of ${summary.total} solved, Python ${summary.python}, TypeScript ${summary.typescript}`}
            pressed={selected === summary.topic}
            onPressedChange={(pressed) => onSelect(pressed ? summary.topic : null)}
            className="h-auto flex-col items-stretch gap-3 rounded-xl bg-card p-3 text-left whitespace-normal hover:border-(--topic)/40 hover:bg-(--topic)/5 aria-pressed:border-(--topic)/70 aria-pressed:bg-(--topic)/12 aria-pressed:shadow-[0_6px_22px_-10px] aria-pressed:shadow-(--topic)/60"
          >
            <span className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <TopicIcon topic={summary.topic}/>
                <span className="text-sm font-medium">{summary.label}</span>
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">{`${summary.solved}/${summary.total}`}</span>
            </span>
            <span className="h-1.5 overflow-hidden rounded-full bg-(--topic)/12">
              <span className="block h-full rounded-full bg-(--topic)" style={{ width: `${summary.total === 0 ? 0 : (summary.solved / summary.total) * 100}%` }}/>
            </span>
            <span className="font-mono text-[0.7rem] font-normal text-muted-foreground">{`Py ${summary.python} · TS ${summary.typescript}`}</span>
          </Toggle>
        ))}
      </div>
    </section>
  );
}
