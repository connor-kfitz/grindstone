import Link from "next/link";

import { notFound } from "next/navigation";

import { Suspense } from "react";
import { DrillWorkspace } from "@/components/drill-workspace";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { loadDrills } from "@/lib/drills";
import { drillPath, topicLabel } from "@/lib/helpers";

export function generateStaticParams() {
  return loadDrills().map((drill) => ({ id: drill.id }));
}

async function DrillDetails({ params }: Pick<PageProps<"/drills/[id]">, "params">) {
  const { id } = await params;
  const drills = loadDrills();
  const drill = drills.find((candidate) => candidate.id === id);
  if (!drill) notFound();
  const path = drillPath(drills, drill);

  return (
    <>
      <header className="flex flex-col gap-3">
        <p data-topic={drill.topic} className="text-sm font-medium text-(--topic)">{`${topicLabel(drill.topic)} · Step ${path.step} of ${path.total}`}</p>
        <div className="flex flex-wrap gap-1">
          <Badge variant="secondary">{drill.difficulty}</Badge>
          {drill.tags.map((tag) => <Badge key={tag} variant="outline">{tag}</Badge>)}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{drill.title}</h1>
        <p className="leading-relaxed text-muted-foreground">{drill.prompt}</p>
      </header>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading editor…</p>}>
        <DrillWorkspace drill={drill} next={path.next ?? null}/>
      </Suspense>
      <nav aria-label="Path" className="grid grid-cols-2 gap-3 border-t pt-5">
        {path.previous && (
          <Link href={`/drills/${path.previous.id}`} className="col-start-1 flex flex-col gap-0.5 rounded-lg border px-3 py-2.5 transition-colors hover:bg-muted/50">
            <span className="text-xs text-muted-foreground">{`← Previous · Step ${path.previous.step}`}</span>
            <span className="font-medium">{path.previous.title}</span>
          </Link>
        )}
        {path.next && (
          <Link href={`/drills/${path.next.id}`} className="col-start-2 flex flex-col items-end gap-0.5 rounded-lg border px-3 py-2.5 text-right transition-colors hover:bg-muted/50">
            <span className="text-xs text-muted-foreground">{`Next · Step ${path.next.step} →`}</span>
            <span className="font-medium">{path.next.title}</span>
          </Link>
        )}
      </nav>
    </>
  );
}

export default function DrillPage({ params }: PageProps<"/drills/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2.5 self-start" })}>
        <span aria-hidden>← </span>All drills
      </Link>
      <Suspense fallback={<p>Loading drill…</p>}>
        <DrillDetails params={params}/>
      </Suspense>
    </main>
  );
}
