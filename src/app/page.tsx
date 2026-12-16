export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3">
      <h1 className="font-mono text-3xl font-semibold tracking-tight">
        Grindstone<span aria-hidden className="text-accent">_</span>
      </h1>
      <p className="text-sm text-muted">Daily reps for coding muscle memory.</p>
    </main>
  );
}
