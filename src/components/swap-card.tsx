"use client";

import type { SwapCheck } from "@/domain/compatibility/types";
import { rankedReasonCodes } from "@/domain/explanations";
import { formatEur, formatEurDelta, formatEurPerGram, formatGramDelta } from "@/domain/format";
import { useI18n } from "@/lib/i18n";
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
  const { locale, t } = useI18n();
  const unfit = check.status === "incompatible";
  const codes = rankedReasonCodes(check);
  const perGram =
    delta.eurPerGramSaved !== null
      ? t("swap.perGramSaved", { price: formatEurPerGram(delta.eurPerGramSaved, locale) })
      : null;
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
              {delta.weightDeltaGrams === null
                ? "— g"
                : formatGramDelta(delta.weightDeltaGrams, locale)}
            </span>
            <span className="block font-mono text-sm text-ink">
              {delta.priceDeltaEur !== null
                ? formatEurDelta(delta.priceDeltaEur, locale)
                : delta.swapCostEur !== null
                  ? formatEur(delta.swapCostEur, locale)
                  : "— €"}
            </span>
          </span>
        </span>
        <span className="mt-2 block">
          <FitBadge
            status={check.status}
            codes={codes}
            checked={check.results.length > 0}
            suffix={perGram}
          />
        </span>
      </button>
    </li>
  );
}
