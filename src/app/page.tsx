import { Suspense } from "react";

import { BrandMark } from "@/components/home/brand-mark";
import { HomeDashboard, UrlHomeDashboard } from "@/components/home/home-dashboard";
import { RandomDrillButton, UrlRandomDrillButton } from "@/components/home/random-drill-button";
import { loadDrills } from "@/lib/drills";
import { problemSummary } from "@/lib/helpers";
import { loadProblems } from "@/lib/problems";

export default function Home() {
  const drills = loadDrills().map(({ id, title, prompt, difficulty, topic, step, tags }) => ({ id, title, prompt, difficulty, topic, step, tags }));
  const problems = loadProblems().map(problemSummary);

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <BrandMark/>
          <div className="flex flex-col gap-0.5">
            <h1 className="text-3xl font-semibold tracking-tight">Grindstone</h1>
            <p className="text-muted-foreground">Daily reps for coding muscle memory.</p>
          </div>
        </div>
        <Suspense fallback={<RandomDrillButton drills={drills}/>}>
          <UrlRandomDrillButton drills={drills}/>
        </Suspense>
      </header>
      <Suspense fallback={<HomeDashboard drills={drills} problems={problems}/>}>
        <UrlHomeDashboard drills={drills} problems={problems}/>
      </Suspense>
    </main>
  );
}
