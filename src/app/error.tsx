"use client";

import Link from "next/link";

/** Route error boundary: a crash shows this instead of a blank page (design system, light). */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center bg-ground px-4">
      <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">Velo Lab</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
        This page hit a problem
      </h1>
      <p className="mt-2 text-ink-body">
        Nothing was stored on a server. Reload to try again, or go back to your garage.
      </p>
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="flex h-12 items-center justify-center rounded-md bg-ink px-5 font-semibold text-surface"
        >
          Reload
        </button>
        <Link
          href="/"
          className="flex h-12 items-center justify-center rounded-md border border-ink px-5 font-semibold text-ink"
        >
          Back to garage
        </Link>
      </div>
    </main>
  );
}
