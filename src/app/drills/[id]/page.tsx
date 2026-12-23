import Link from "next/link";

import { notFound } from "next/navigation";

import { Suspense } from "react";
import { DrillHeaderStatus } from "@/components/drill-header-status";
import { DrillPrompt } from "@/components/drill-prompt";
import { DrillWorkspace } from "@/components/drill-workspace";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { loadDrills } from "@/lib/drills";
import { drillBadges, drillPath, topicLabel } from "@/lib/helpers";

export function generateStaticParams() {
  return loadDrills().map((drill) => ({ id: drill.id }));
}

async function DrillDetails({ params }: Pick<PageProps<"/drills/[id]">, "params">) {
  const { id } = await params;
  const drills = loadDrills();
  const drill = drills.find((candidate) => candidate.id === id);
  if (!drill) notFound();
  const path = drillPath(drills, drill);
  const badges = drillBadges(drill);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10">
      <div className="contents lg:sticky lg:top-8 lg:flex lg:flex-col lg:gap-6 lg:self-start">
        <header className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p data-topic={drill.topic} className="text-sm font-medium text-(--topic)">{`${topicLabel(drill.topic)} · Step ${path.step} of ${path.total}`}</p>
            <DrillHeaderStatus drillId={drill.id}/>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-balance">{drill.title}</h1>
          <DrillPrompt drill={drill}/>
          {badges.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {badges.map((badge) => <Badge key={badge} variant="outline" className="text-muted-foreground">{badge}</Badge>)}
            </div>
          )}
        </header>
        <nav aria-label="Path" className="order-last grid grid-cols-2 gap-3 border-t pt-5 lg:order-none">
          {path.previous && (
            <Link href={`/drills/${path.previous.id}`} className="col-start-1 flex flex-col gap-0.5 rounded-lg border px-3 py-2.5 transition-colors hover:bg-muted/50">
              <span className="text-xs text-muted-foreground">{`← Previous · Step ${path.previous.step}`}</span>
              <span className="text-sm font-medium">{path.previous.title}</span>
            </Link>
          )}
          {path.next && (
            <Link href={`/drills/${path.next.id}`} className="col-start-2 flex flex-col items-end gap-0.5 rounded-lg border px-3 py-2.5 text-right transition-colors hover:bg-muted/50">
              <span className="text-xs text-muted-foreground">{`Next · Step ${path.next.step} →`}</span>
              <span className="text-sm font-medium">{path.next.title}</span>
            </Link>
          )}
        </nav>
      </div>
      <Suspense fallback={<div aria-hidden className="h-96 animate-pulse rounded-xl bg-muted/40"/>}>
        <DrillWorkspace drill={drill} next={path.next ?? null}/>
      </Suspense>
    </div>
  );
}

export default function DrillPage({ params }: PageProps<"/drills/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2.5 self-start" })}>
        <span aria-hidden>← </span>All drills
      </Link>
      <Suspense fallback={<div aria-hidden className="h-96 animate-pulse rounded-xl bg-muted/40"/>}>
        <DrillDetails params={params}/>
      </Suspense>
    </main>
  );
}
