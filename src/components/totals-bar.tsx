"use client";

import { formatEur, formatKg } from "@/domain/format";
import { useI18n } from "@/lib/i18n";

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
      <p className="whitespace-nowrap text-xs text-on-invert-muted">{label}</p>
      <p className="whitespace-nowrap font-mono text-[22px] leading-tight">{children}</p>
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
  const { locale, t } = useI18n();
  const previewing = previewGrams !== null;
  const valueSuffix = valueIsPartial ? "+" : "";
  return (
    <div className="sticky bottom-0 z-40 shrink-0 bg-invert-surface text-on-invert lg:static">
      <div className="flex h-16 w-full items-center gap-6 px-4 sm:gap-10 sm:px-10">
        <Stat label={t("totals.weight")}>
          {formatKg(currentGrams, locale)}
          {previewing ? <Arrow>{formatKg(previewGrams, locale)}</Arrow> : null}
        </Stat>
        <Stat label={t("totals.swapCost")} className={previewing ? "" : "hidden sm:block"}>
          {previewing ? (swapCostEur !== null ? formatEur(swapCostEur, locale) : "—") : "—"}
        </Stat>
        {/* While previewing on a phone, weight → preview + swap cost is all that fits (mockup). */}
        <Stat label={t("totals.bikeValue")} className={previewing ? "hidden sm:block" : ""}>
          {formatEur(valueEur, locale)}
          {valueSuffix}
          {previewing && previewValueEur !== null ? (
            <Arrow>
              {formatEur(previewValueEur, locale)}
              {valueSuffix}
            </Arrow>
          ) : null}
        </Stat>
        <p
          className={`ml-auto text-right text-sm text-on-invert-muted ${previewing ? "hidden sm:block" : ""}`}
        >
          {previewing
            ? t("totals.preview")
            : hasSelection
              ? t("totals.pickAlternative")
              : t("totals.tapPart")}
        </p>
      </div>
    </div>
  );
}
