"use client";

import { formatGrams } from "@/domain/format";
import type { Component } from "@/domain/schemas";

interface PartRowProps {
  index: number;
  slotLabel: string;
  component: Component | undefined;
  unknownLabel?: string;
  active: boolean;
  onSelect: () => void;
}

/** One identified (or unknown) part in the garage list; mirrors the stage markers. */
export function PartRow({
  index,
  slotLabel,
  component,
  unknownLabel,
  active,
  onSelect,
}: PartRowProps) {
  return (
    <li className="border-b border-line last:border-b-0">
      <button
        type="button"
        aria-pressed={active}
        onClick={onSelect}
        className="flex min-h-11 w-full items-center gap-3 py-2.5 text-left"
      >
        <span
          aria-hidden="true"
          className={
            active
              ? "flex h-6 w-6 shrink-0 items-center justify-center rounded-pill bg-signal font-mono text-xs font-semibold text-on-invert"
              : "flex h-6 w-6 shrink-0 items-center justify-center rounded-pill border border-line font-mono text-xs text-ink-muted"
          }
        >
          {index}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-ink-muted">
            {component ? component.brand : slotLabel}
          </span>
          <span
            className={
              active
                ? "block truncate font-semibold text-signal-ink"
                : "block truncate font-semibold text-ink"
            }
          >
            {component ? component.model : (unknownLabel ?? "Unknown")}
          </span>
        </span>
        <span className="shrink-0 text-right font-mono text-sm text-ink">
          {component ? formatGrams(component.weightGrams) : "— g"}
        </span>
      </button>
    </li>
  );
}
