export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-4 py-16 sm:px-10">
      <p className="font-mono text-xs tracking-[0.12em] text-ink-muted">
        VELO LAB / WORK IN PROGRESS
      </p>
      <h1 className="font-display text-4xl font-bold tracking-tight">
        Snap your bike, then try any upgrade before you spend a euro.
      </h1>
      <p className="text-ink-body">
        A digital garage for road cyclists: identify your components from a photo, then compare
        swaps by weight, price and compatibility.
      </p>
      <p className="text-sm text-ink-muted">Built for the Nebius AI Builder Hackathon.</p>
    </main>
  );
}
