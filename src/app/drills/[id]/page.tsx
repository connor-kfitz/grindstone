import Link from "next/link";

import { notFound } from "next/navigation";

import { Suspense } from "react";
import { DrillWorkspace } from "@/components/drill-workspace";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { loadDrills } from "@/lib/drills";

export function generateStaticParams() {
  return loadDrills().map((drill) => ({ id: drill.id }));
}

async function DrillDetails({ params }: Pick<PageProps<"/drills/[id]">, "params">) {
  const { id } = await params;
  const drill = loadDrills().find((candidate) => candidate.id === id);
  if (!drill) notFound();

  return (
    <>
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1">
          <Badge variant="secondary">{drill.difficulty}</Badge>
          {drill.tags.map((tag) => <Badge key={tag} variant="outline">{tag}</Badge>)}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{drill.title}</h1>
        <p className="leading-relaxed text-muted-foreground">{drill.prompt}</p>
      </header>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading editor…</p>}>
        <DrillWorkspace drill={drill}/>
      </Suspense>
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
