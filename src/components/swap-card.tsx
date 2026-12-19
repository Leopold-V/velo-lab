"use client";

import type { SwapCheck } from "@/domain/compatibility/types";
import { formatEur, formatEurDelta, formatGramDelta, formatGrams } from "@/domain/format";
import type { Component } from "@/domain/schemas";
import type { SwapDelta } from "@/domain/totals";
import { FitBadge } from "./fit-badge";

interface SwapCardProps {
  component: Component;
  delta: SwapDelta;
  check: SwapCheck;
  selected: boolean;
  onSelect: () => void;
}

/** One catalog alternative for the selected slot, with deltas and fit status. */
export function SwapCard({ component, delta, check, selected, onSelect }: SwapCardProps) {
  const unfit = check.status === "incompatible";
  const codes = check.results.filter((r) => r.status !== "ok").map((r) => r.code);
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className={
          selected
            ? "w-full rounded-lg border-2 border-signal bg-signal-tint p-4 text-left"
            : unfit
              ? "w-full rounded-lg border border-dashed border-line bg-surface-disabled p-4 text-left"
              : "w-full rounded-lg border border-line bg-surface p-4 text-left"
        }
      >
        <span className="flex items-start justify-between gap-3">
          <span className="min-w-0">
            <span className="block text-sm text-ink-muted">{component.brand}</span>
            <span className="block font-semibold text-ink">{component.model}</span>
          </span>
          <span className="shrink-0 text-right">
            <span
              className={
                delta.weightDeltaGrams !== null && delta.weightDeltaGrams < 0
                  ? "block font-mono font-semibold text-positive"
                  : "block font-mono font-semibold text-ink"
              }
            >
              {delta.weightDeltaGrams === null ? "— g" : formatGramDelta(delta.weightDeltaGrams)}
            </span>
            <span className="block font-mono text-sm text-ink-muted">
              {formatGrams(component.weightGrams)}
            </span>
            {delta.priceDeltaEur !== null ? (
              <span className="block font-mono text-sm text-ink-muted">
                {formatEurDelta(delta.priceDeltaEur)}
              </span>
            ) : delta.swapCostEur !== null ? (
              <span className="block font-mono text-sm text-ink-muted">
                {formatEur(delta.swapCostEur)}
              </span>
            ) : null}
          </span>
        </span>
        <span className="mt-2 block">
          <FitBadge status={check.status} codes={codes} />
        </span>
      </button>
    </li>
  );
}
