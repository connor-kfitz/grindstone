import Link from "next/link";

import { loadDrills } from "@/lib/drills";

export default function Home() {
  const drills = loadDrills();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-6 py-12">
      <header className="flex flex-col gap-3">
        <h1 className="font-mono text-3xl font-semibold tracking-tight">
          Grindstone<span aria-hidden className="text-accent">_</span>
        </h1>
        <p className="text-sm text-muted">Daily reps for coding muscle memory.</p>
      </header>

      <section aria-labelledby="drills-heading" className="flex flex-col gap-3">
        <h2 id="drills-heading" className="text-xs font-medium uppercase tracking-wider text-muted">
          Drills <span className="font-mono">({drills.length})</span>
        </h2>
        <ul aria-label="Drills" className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
          {drills.map((drill) => (
            <li key={drill.id}>
              <Link
                href={`/drills/${drill.id}`}
                className="flex flex-col gap-1 px-4 py-3 outline-none transition-colors hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
              >
                <span className="font-medium">{drill.title}</span>
                <span className="font-mono text-xs uppercase tracking-wider text-muted">
                  <span className="text-accent">{drill.difficulty}</span> · {drill.tags.join(", ")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
