import Link from "next/link";

import { ArrowRightIcon, CalendarClockIcon } from "lucide-react";

import { TopicIcon } from "@/components/home/topic-icon";
import { Card, CardContent } from "@/components/ui/card";
import { isReviewDue, languageLabel, pluralize, relativeDay } from "@/lib/helpers";
import type { ScheduledReview } from "@/types/progress.types";

const shownReviews = 6;

export function ReviewCard({ reviews, today }: { reviews: ScheduledReview[]; today: Date | null }) {
  const due = today ? reviews.filter((review) => isReviewDue(review, today)) : [];
  const upcoming = reviews[due.length];
  const hidden = due.length - shownReviews;

  return (
    <Card role="region" aria-label="Reviews">
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <CalendarClockIcon aria-hidden className={`size-5 ${due.length > 0 ? "text-brand" : "text-muted-foreground"}`}/>
          <h2 className="font-medium">{due.length > 0 ? `${pluralize(due.length, "review")} due today` : today ? "No reviews due" : "Reviews"}</h2>
          {today && due.length === 0 && (
            <p className="text-muted-foreground">
              {upcoming ? `Next one ${relativeDay(upcoming.due, today)}: ${upcoming.drill.title} in ${languageLabel(upcoming.language)}.` : "Drills you miss come back here for another try."}
            </p>
          )}
        </div>
        {due.length > 0 && (
          <ul aria-label="Due reviews" className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {due.slice(0, shownReviews).map(({ drill, language }) => (
              <li key={`${drill.id}:${language}`} data-topic={drill.topic}>
                <Link
                  href={`/drills/${drill.id}?lang=${language}&review=1`}
                  className="group/row flex h-full items-center gap-3 rounded-lg border px-3 py-2.5 outline-none transition-colors hover:bg-(--topic)/8 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <TopicIcon topic={drill.topic}/>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-medium">{drill.title}</span>
                    {" "}
                    <span className="text-xs text-muted-foreground">{`Review in ${languageLabel(language)}`}</span>
                  </span>
                  <ArrowRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-hover/row:translate-x-0.5"/>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {hidden > 0 && <p className="text-xs text-muted-foreground">{`${hidden} more after these.`}</p>}
      </CardContent>
    </Card>
  );
}
