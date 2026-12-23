"use client";

import { ZapIcon } from "lucide-react";
import { useRouter } from "next/navigation";

import { useEffect, useLayoutEffect, useState } from "react";

import { FlashDrill } from "@/components/flash/flash-drill";
import { FlashSummary } from "@/components/flash/flash-summary";
import { LanguageSelect } from "@/components/language-select";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { usePythonStatus } from "@/hooks/use-drill-runner";
import { useProgress, useToday } from "@/hooks/use-progress";
import { readVariation } from "@/lib/drafts";
import { flashDrills, flashSeconds, flashSessionSize, withOtherVariation } from "@/lib/helpers";
import { readProgress } from "@/lib/progress";
import { warmPython } from "@/lib/runner-worker";
import type { Drill } from "@/types/drill.types";
import type { FlashSessionState } from "@/types/progress.types";
import type { DrillLanguageId } from "@/types/runner.types";

const pythonWarmDelayMs = 500;

function FlashSession({ drills }: { drills: Drill[] }) {
  const progress = useProgress();
  const today = useToday();
  const [picked, setPicked] = useState<DrillLanguageId | null>(null);
  const [session, setSession] = useState<FlashSessionState | null>(null);
  const pythonStatus = usePythonStatus();
  const language = picked ?? progress.last?.language ?? "python";
  const position = session?.results.length ?? 0;
  const drill = session?.drills[position];

  useLayoutEffect(() => () => {
    setSession((current) => (current && current.results.length < current.drills.length ? null : current));
  }, []);

  useEffect(() => {
    if (language !== "python" || pythonStatus !== "cold") return;
    const timer = setTimeout(warmPython, pythonWarmDelayMs);
    return () => clearTimeout(timer);
  }, [language, pythonStatus]);

  const start = () => {
    setPicked(language);
    setSession({
      language,
      drills: flashDrills(drills, readProgress(), language, new Date()).map((entry) => withOtherVariation(entry, readVariation(entry.id), Math.random())),
      results: []
    });
  }

  if (session && drill) {
    return (
      <FlashDrill
        key={drill.id}
        drill={drill}
        language={session.language}
        position={position + 1}
        total={session.drills.length}
        onNext={(result) => setSession({ ...session, results: [...session.results, result] })}
      />
    );
  }
  if (session) return <FlashSummary session={session} onRestart={() => setSession(null)}/>;

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="flex items-center gap-2 text-3xl font-semibold tracking-tight">
          <ZapIcon aria-hidden className="size-6 text-brand"/>
          Flash mode
        </h1>
        <p className="max-w-prose text-muted-foreground">{`${flashSessionSize} drills, ${flashSeconds} seconds each. Due reviews come first, then drills you've solved, then new ones.`}</p>
      </header>
      <Card className="max-w-2xl">
        <CardContent className="flex flex-col gap-4">
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-muted-foreground marker:text-brand">
            <li>Run as often as you like until the time is up.</li>
            <li>A drill you miss comes back for review tomorrow.</li>
            <li>Leaving or reloading ends the session. Drills you finished stay recorded.</li>
          </ul>
          <div className="flex flex-wrap items-center gap-2">
            <LanguageSelect value={language} onChange={setPicked}/>
            <Button disabled={!today} onClick={start}>Start</Button>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

export function FlashMode({ drills }: { drills: Drill[] }) {
  const { bfcacheId } = useRouter();
  return <FlashSession key={bfcacheId} drills={drills}/>;
}
