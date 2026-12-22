import Link from "next/link";

import { notFound } from "next/navigation";

import { Suspense } from "react";
import { ProblemHeaderStatus } from "@/components/problem-header-status";
import { ProblemWorkspace } from "@/components/problem-workspace";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { difficultyLabel, pluralize } from "@/lib/helpers";
import { loadProblems } from "@/lib/problems";

export function generateStaticParams() {
  return loadProblems().map((problem) => ({ id: problem.id }));
}

async function ProblemDetails({ params }: Pick<PageProps<"/problems/[id]">, "params">) {
  const { id } = await params;
  const problem = loadProblems().find((candidate) => candidate.id === id);
  if (!problem) notFound();

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-muted-foreground">{`Problem · ${pluralize(problem.levels.length, "level")}`}</p>
          <ProblemHeaderStatus problem={problem}/>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-balance">{problem.title}</h1>
        <p className="max-w-prose leading-relaxed text-muted-foreground">{problem.summary}</p>
        <div className="flex flex-wrap gap-1">
          {[difficultyLabel(problem.difficulty), ...problem.tags].map((badge) => <Badge key={badge} variant="outline" className="text-muted-foreground">{badge}</Badge>)}
        </div>
      </header>
      <Suspense fallback={<div aria-hidden className="h-96 animate-pulse rounded-xl bg-muted/40"/>}>
        <ProblemWorkspace problem={problem}/>
      </Suspense>
    </div>
  );
}

export default function ProblemPage({ params }: PageProps<"/problems/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2.5 self-start" })}>
        <span aria-hidden>← </span>Home
      </Link>
      <Suspense fallback={<div aria-hidden className="h-96 animate-pulse rounded-xl bg-muted/40"/>}>
        <ProblemDetails params={params}/>
      </Suspense>
    </main>
  );
}
