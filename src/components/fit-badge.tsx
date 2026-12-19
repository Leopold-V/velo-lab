"use client";

import type { CompatibilityStatus } from "@/domain/compatibility/types";
import { useI18n, type MessageKey } from "@/lib/i18n";

const REASON_KEYS: Record<string, MessageKey> = Object.fromEntries(
  [
    "speeds-mismatch",
    "freehub-unsupported",
    "freehub-swap-needed",
    "freehub-unknown",
    "cassette-exceeds-derailleur-capacity",
    "cassette-capacity-unknown",
    "shifting-mismatch",
    "shifting-unknown",
    "brake-type-mismatch",
    "brake-type-unknown",
    "rotor-mount-adapter-needed",
    "rotor-mount-rotors-needed",
    "rotor-mount-unknown",
    "front-axle-mismatch",
    "rear-axle-mismatch",
    "front-axle-unknown",
    "rear-axle-unknown",
    "tire-too-wide-for-frame",
    "tire-clearance-unknown",
    "hookless-needs-tubeless-tire",
    "tire-too-narrow-for-hookless-rim",
    "tire-narrower-than-recommended",
    "tire-wider-than-recommended",
    "tire-rim-unknown",
    "tire-rim-range-unknown",
    "tire-tubeless-unknown",
    "rim-hookless-unknown",
    "speeds-unknown",
  ].map((code) => [code, `reason.${code}` as MessageKey]),
);

interface FitBadgeProps {
  status: CompatibilityStatus;
  /** Machine-readable codes of the non-ok rules, worst first. */
  codes: string[];
  /** Optional trailing note, e.g. "€2.62 per gram saved" (mockup). */
  suffix?: string | null;
  /**
   * False when no compatibility rule applies to the part (saddle, stem…): an "ok" then means
   * "nothing was checked", so the badge says so instead of claiming it fits.
   */
  checked?: boolean;
}

/** Compatibility status: icon + words + colour, from the domain rules only. */
export function FitBadge({ status, codes, suffix, checked = true }: FitBadgeProps) {
  const { t } = useI18n();
  const reasonKey = codes.map((code) => REASON_KEYS[code]).find((key) => key !== undefined);
  const reason = reasonKey ? t(reasonKey) : undefined;
  const config = {
    ok: checked
      ? { icon: "✓", text: t("fit.ok"), className: "text-positive" }
      : { icon: "–", text: t("fit.notChecked"), className: "text-ink-muted" },
    warning: {
      icon: "⚠",
      text: reason ? t("fit.warning", { reason }) : t("fit.warningPlain"),
      className: "text-warning",
    },
    unknown: {
      icon: "?",
      text: reason ? t("fit.unknown", { reason }) : t("fit.unknownPlain"),
      className: "text-warning",
    },
    incompatible: {
      icon: "✕",
      text: reason ? t("fit.incompatible", { reason }) : t("fit.incompatiblePlain"),
      className: "text-negative",
    },
  }[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${config.className}`}
    >
      <span aria-hidden="true" className="font-mono">
        {config.icon}
      </span>
      {config.text}
      {suffix ? <span>· {suffix}</span> : null}
    </span>
  );
}
