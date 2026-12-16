import Link from "next/link";

import { notFound } from "next/navigation";

import { Suspense } from "react";
import { DrillWorkspace } from "@/components/drill-workspace";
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
      <header className="flex flex-col gap-3 border-b border-border pb-6">
        <p className="font-mono text-xs uppercase tracking-wider text-muted">
          <span className="text-accent">{drill.difficulty}</span> · {drill.tags.join(", ")}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">{drill.title}</h1>
        <p className="leading-relaxed text-foreground/85">{drill.prompt}</p>
      </header>
      <DrillWorkspace drill={drill}/>
    </>
  );
}

export default function DrillPage({ params }: PageProps<"/drills/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <Link href="/" className="self-start rounded-sm text-sm text-muted outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-accent">
        <span aria-hidden>← </span>All drills
      </Link>
      <Suspense fallback={<p>Loading drill…</p>}>
        <DrillDetails params={params}/>
      </Suspense>
    </main>
  );
}
