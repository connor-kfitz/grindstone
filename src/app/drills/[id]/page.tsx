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
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{drill.title}</h1>
        <p className="text-sm text-neutral-600">
          {drill.difficulty} · {drill.tags.join(", ")}
        </p>
        <p>{drill.prompt}</p>
      </header>
      <DrillWorkspace drill={drill}/>
    </>
  );
}

export default function DrillPage({ params }: PageProps<"/drills/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <Suspense fallback={<p>Loading drill…</p>}>
        <DrillDetails params={params}/>
      </Suspense>
    </main>
  );
}
