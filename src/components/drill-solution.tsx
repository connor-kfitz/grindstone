export function DrillSolution({ summary, solution }: { summary: string; solution: string }) {
  return (
    <details className="rounded-lg border px-3 py-2 text-sm">
      <summary className="cursor-pointer text-muted-foreground hover:text-foreground">{summary}</summary>
      <pre className="mt-2 overflow-auto rounded-md bg-background/60 p-3 font-mono text-xs leading-relaxed">{solution}</pre>
    </details>
  );
}
