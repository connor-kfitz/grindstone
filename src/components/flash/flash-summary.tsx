import Link from "next/link";

import { ArrowRightIcon, CheckIcon, TimerOffIcon } from "lucide-react";

import { useEffect, useRef } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { languageLabel, pluralize } from "@/lib/helpers";
import type { FlashSessionState } from "@/types/progress.types";

export function FlashSummary({ session, onRestart }: { session: FlashSessionState; onRestart: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { drills, results, language } = session;
  const passed = results.filter((result) => result.passed).length;

  useEffect(() => headingRef.current?.focus(), []);

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 ref={headingRef} tabIndex={-1} className="text-3xl font-semibold tracking-tight outline-none">{`${passed} of ${drills.length} passed`}</h1>
        <p className="text-muted-foreground">
          {`Flash session in ${languageLabel(language)}. ${passed < drills.length ? "Missed drills come back for review tomorrow." : "Every drill solved in time."}`}
        </p>
      </header>
      <ul aria-label="Session results" className="flex flex-col gap-2">
        {drills.map((drill, index) => {
          const result = results[index];
          return (
            <li key={drill.id}>
              <Link
                href={`/drills/${drill.id}?lang=${language}`}
                className="group/row flex items-center gap-3 rounded-lg border px-3 py-2.5 outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {result?.passed ? <CheckIcon aria-hidden className="size-5 shrink-0 text-success"/> : <TimerOffIcon aria-hidden className="size-5 shrink-0 text-destructive"/>}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{drill.title}</span>
                  {" "}
                  <span className="text-xs text-muted-foreground">{result?.passed ? `Passed in ${pluralize(result.seconds, "second")}` : "Missed, time ran out"}</span>
                </span>
                {" "}
                <span className="text-sm text-muted-foreground">Practice</span>
                <ArrowRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-hover/row:translate-x-0.5"/>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button onClick={onRestart}>New session</Button>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>Done</Link>
      </div>
    </div>
  );
}
