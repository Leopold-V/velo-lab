"use client";

import type { SwapCheck } from "@/domain/compatibility/types";
import { formatEur, formatEurDelta, formatGramDelta } from "@/domain/format";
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

/** Catalog alternative card (mockup): brand/model left, weight delta + price right, fit badge. */
export function SwapCard({ component, delta, check, selected, onSelect }: SwapCardProps) {
  const unfit = check.status === "incompatible";
  const codes = check.results.filter((r) => r.status !== "ok").map((r) => r.code);
  const perGram =
    delta.eurPerGramSaved !== null ? `€${delta.eurPerGramSaved.toFixed(2)} per gram saved` : null;
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className={
          selected
            ? "w-full rounded-lg border-2 border-signal bg-signal-tint p-3.5 text-left"
            : unfit
              ? "w-full rounded-lg border border-dashed border-line bg-surface-disabled p-3.5 text-left"
              : "w-full rounded-lg border border-line bg-surface p-3.5 text-left"
        }
      >
        <span className="flex items-start justify-between gap-3">
          <span className="min-w-0">
            <span className="block text-sm text-ink-muted">{component.brand}</span>
            <span className={`block font-semibold ${unfit ? "text-ink-muted" : "text-ink"}`}>
              {component.model}
            </span>
          </span>
          <span className="shrink-0 text-right">
            <span
              className={
                delta.weightDeltaGrams !== null && delta.weightDeltaGrams < 0 && !unfit
                  ? "block font-mono font-semibold text-positive"
                  : "block font-mono font-semibold text-ink-muted"
              }
            >
              {delta.weightDeltaGrams === null ? "— g" : formatGramDelta(delta.weightDeltaGrams)}
            </span>
            <span className="block font-mono text-sm text-ink">
              {delta.priceDeltaEur !== null
                ? formatEurDelta(delta.priceDeltaEur)
                : delta.swapCostEur !== null
                  ? formatEur(delta.swapCostEur)
                  : "— €"}
            </span>
          </span>
        </span>
        <span className="mt-2 block">
          <FitBadge status={check.status} codes={codes} suffix={perGram} />
        </span>
      </button>
    </li>
  );
}
