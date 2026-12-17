import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { loadDrills } from "@/lib/drills";

export default function Home() {
  const drills = loadDrills();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 py-12">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight">Grindstone</h1>
        <p className="text-muted-foreground">Daily reps for coding muscle memory.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 id="drills-heading">Drills</h2>
          </CardTitle>
          <CardDescription>{drills.length} drills, each in Python and TypeScript.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul aria-labelledby="drills-heading" className="flex flex-col divide-y">
            {drills.map((drill) => (
              <li key={drill.id}>
                <Link
                  href={`/drills/${drill.id}`}
                  className="-mx-2 flex flex-wrap items-center justify-between gap-2 rounded-md px-2 py-3 outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="font-medium">{drill.title}</span>
                  <span className="flex flex-wrap gap-1">
                    <Badge variant="secondary">{drill.difficulty}</Badge>
                    {drill.tags.map((tag) => <Badge key={tag} variant="outline">{tag}</Badge>)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </main>
  );
}
