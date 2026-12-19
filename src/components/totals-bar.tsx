"use client";

import { formatEur, formatKg } from "@/domain/format";

interface TotalsBarProps {
  currentGrams: number;
  previewGrams: number | null;
  /** Candidate list price; null when the catalog has none (shown as —). */
  swapCostEur: number | null;
  /** Sum of known list prices on the bike; partial when some parts are unpriced. */
  valueEur: number;
  previewValueEur: number | null;
  valueIsPartial: boolean;
  /** True when a part is selected (mobile hint otherwise, mockup p.4). */
  hasSelection: boolean;
}

function Stat({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-xs text-on-invert-muted">{label}</p>
      <p className="font-mono text-[22px] leading-tight">{children}</p>
    </div>
  );
}

function Arrow({ children }: { children: React.ReactNode }) {
  return (
    <>
      <span className="text-sm text-on-invert-muted"> → </span>
      <span className="text-base text-on-invert-signal">{children}</span>
    </>
  );
}

/** Full-width black totals bar (mockup): weight, swap cost, bike value, preview state. */
export function TotalsBar({
  currentGrams,
  previewGrams,
  swapCostEur,
  valueEur,
  previewValueEur,
  valueIsPartial,
  hasSelection,
}: TotalsBarProps) {
  const previewing = previewGrams !== null;
  const valueSuffix = valueIsPartial ? "+" : "";
  return (
    <div className="sticky bottom-0 z-20 shrink-0 bg-invert-surface text-on-invert lg:static">
      <div className="flex h-16 w-full items-center gap-6 px-4 sm:gap-10 sm:px-10">
        <Stat label="Total weight">
          {formatKg(currentGrams)}
          {previewing ? <Arrow>{formatKg(previewGrams)}</Arrow> : null}
        </Stat>
        <Stat label="Swap cost" className={previewing ? "" : "hidden sm:block"}>
          {previewing ? (swapCostEur !== null ? formatEur(swapCostEur) : "—") : "—"}
        </Stat>
        <Stat label="Bike value">
          {formatEur(valueEur)}
          {valueSuffix}
          {previewing && previewValueEur !== null ? (
            <Arrow>
              {formatEur(previewValueEur)}
              {valueSuffix}
            </Arrow>
          ) : null}
        </Stat>
        <p className="ml-auto text-right text-sm text-on-invert-muted">
          {previewing ? (
            "Preview · not saved"
          ) : hasSelection ? (
            "Pick an alternative"
          ) : (
            <>
              Tap a part
              <span className="block sm:inline"> to compare</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
