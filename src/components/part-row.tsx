"use client";

import { formatGrams } from "@/domain/format";
import type { Component } from "@/domain/schemas";

interface PartRowProps {
  slotLabel: string;
  component: Component | undefined;
  unknownLabel?: string;
  active: boolean;
  onSelect: () => void;
}

/** One part line under the stage (mockup): brand muted + model left, weight mono right. */
export function PartRow({ slotLabel, component, unknownLabel, active, onSelect }: PartRowProps) {
  return (
    <li className="border-b border-line">
      <button
        type="button"
        aria-pressed={active}
        aria-label={`${slotLabel}: ${component ? `${component.brand} ${component.model}` : (unknownLabel ?? "Unknown")}`}
        onClick={onSelect}
        className="flex min-h-11 w-full items-baseline justify-between gap-3 py-2.5 text-left lg:min-h-7 lg:py-1 lg:text-[13px] lg:leading-5"
      >
        <span className={`min-w-0 truncate ${active ? "font-semibold text-signal-ink" : ""}`}>
          {component ? (
            <>
              <span className={active ? "" : "text-ink-muted"}>{component.brand} </span>
              <span className={active ? "" : "text-ink"}>{component.model}</span>
            </>
          ) : (
            <span className="text-ink-muted">{unknownLabel ?? "Unknown"}</span>
          )}
        </span>
        <span
          className={`shrink-0 font-mono text-sm ${active ? "font-semibold text-signal-ink" : "text-ink"}`}
        >
          {component ? formatGrams(component.weightGrams) : "— g"}
        </span>
      </button>
    </li>
  );
}
