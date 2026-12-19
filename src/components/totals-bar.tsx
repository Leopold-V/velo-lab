"use client";

import { formatGramDelta, formatKg } from "@/domain/format";

interface TotalsBarProps {
  /** Weight of identified parts, grams. */
  currentGrams: number;
  /** Preview weight after the selected swap; null when no preview. */
  previewGrams: number | null;
  onApply: () => void;
  onReset: () => void;
}

/** Pinned totals bar: current weight, or before → after while previewing a swap. */
export function TotalsBar({ currentGrams, previewGrams, onApply, onReset }: TotalsBarProps) {
  const previewing = previewGrams !== null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 bg-invert-surface text-on-invert">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-10">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-on-invert-muted">
            {previewing ? "Preview · not saved" : "Identified parts"}
          </p>
          <p className="font-mono text-[22px] leading-tight">
            {formatKg(currentGrams)}
            {previewing ? (
              <>
                <span className="text-on-invert-muted"> → </span>
                <span className="text-on-invert-signal">{formatKg(previewGrams)}</span>
                <span className="ml-2 text-sm text-on-invert-muted">
                  {formatGramDelta(previewGrams - currentGrams)}
                </span>
              </>
            ) : null}
          </p>
        </div>
        {previewing ? (
          <>
            <button
              type="button"
              onClick={onReset}
              className="h-12 rounded-md border border-on-invert-muted px-4 font-semibold text-on-invert"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={onApply}
              className="h-12 rounded-md bg-on-invert px-4 font-semibold text-invert-surface"
            >
              Apply swap
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
