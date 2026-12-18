import { TopicIcon } from "@/components/home/topic-icon";
import { Toggle } from "@/components/ui/toggle";
import { languageIds, languageInfo, languageLabel } from "@/lib/helpers";
import type { DrillTopic } from "@/types/drill.types";
import type { TopicSummary } from "@/types/progress.types";

export function TopicFilters({ summaries, selected, onSelect }: { summaries: TopicSummary[]; selected: DrillTopic | null; onSelect: (topic: DrillTopic | null) => void }) {
  return (
    <div role="group" aria-label="Topics" className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-5">
        {summaries.map((summary) => (
          <Toggle
            key={summary.topic}
            variant="outline"
            data-topic={summary.topic}
            aria-label={`${summary.label}: ${summary.solved} of ${summary.total} solved, ${languageIds.map((language) => `${languageLabel(language)} ${summary.byLanguage[language]}`).join(", ")}`}
            pressed={selected === summary.topic}
            onPressedChange={(pressed) => onSelect(pressed ? summary.topic : null)}
            className="h-auto w-40 shrink-0 snap-start flex-col items-stretch gap-3 rounded-xl sm:w-auto bg-card p-3 text-left whitespace-normal hover:border-(--topic)/40 hover:bg-(--topic)/5 aria-pressed:border-(--topic)/70 aria-pressed:bg-(--topic)/12"
          >
            <span className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <TopicIcon topic={summary.topic}/>
                <span className="text-sm font-medium">{summary.label}</span>
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">{`${summary.solved}/${summary.total}`}</span>
            </span>
            <span aria-hidden className="flex flex-col gap-1">
              {languageIds.map((language) => (
                <span key={language} className="flex items-center gap-2 font-mono text-[0.7rem] font-normal text-muted-foreground">
                  <span className="w-4">{languageInfo[language].shortLabel}</span>
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-(--topic)/12">
                    <span className="block h-full rounded-full bg-(--topic) transition-[width] duration-500" style={{ width: `${summary.total === 0 ? 0 : (summary.byLanguage[language] / summary.total) * 100}%` }}/>
                  </span>
                  <span className="w-4 text-right tabular-nums">{summary.byLanguage[language]}</span>
                </span>
              ))}
            </span>
          </Toggle>
        ))}
    </div>
  );
}
