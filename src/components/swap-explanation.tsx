"use client";

import {
  EXPLANATION_SUMMARY_LIMIT,
  type ExplanationItem,
  type ExplanationTone,
  type SwapExplanation as SwapExplanationData,
} from "@/domain/explanations";
import { renderExplanationItem, renderExtraPart } from "@/lib/explanation-text";
import { useI18n } from "@/lib/i18n";

const TONE_ICON: Record<ExplanationTone, { icon: string; className: string }> = {
  ok: { icon: "✓", className: "text-positive" },
  warning: { icon: "⚠", className: "text-warning" },
  unknown: { icon: "?", className: "text-warning" },
  incompatible: { icon: "✕", className: "text-negative" },
};

const EYEBROW = "font-mono text-xs uppercase tracking-[0.12em] text-ink-muted";

function Sentence({ item }: { item: ExplanationItem }) {
  const { locale, t } = useI18n();
  const tone = TONE_ICON[item.tone];
  return (
    <li className="flex gap-2 text-sm leading-relaxed text-ink-body">
      <span aria-hidden="true" className={`w-3.5 shrink-0 font-mono ${tone.className}`}>
        {tone.icon}
      </span>
      <span>{renderExplanationItem(item, t, locale)}</span>
    </li>
  );
}

/**
 * Why the selected swap fits or not, in a mechanic's words: deterministic sentences built from
 * the compatibility rules (`explainSwap`), worst first; extra parts to buy listed apart; the
 * remaining sentences behind "Details". The sentence itself carries the meaning, the icon and
 * colour only repeat it.
 */
export function SwapExplanation({ explanation }: { explanation: SwapExplanationData }) {
  const { locale, t } = useI18n();
  const summary = explanation.items.slice(0, EXPLANATION_SUMMARY_LIMIT);
  const rest = explanation.items.slice(EXPLANATION_SUMMARY_LIMIT);
  return (
    <section aria-label={t("explain.label")} className="mt-4">
      <ul className="flex flex-col gap-1.5">
        {summary.map((item, index) => (
          <Sentence key={`${index}-${item.key}`} item={item} />
        ))}
      </ul>
      {explanation.extraParts.length > 0 ? (
        <div className="mt-3">
          <p className={EYEBROW}>{t("explain.extraTitle")}</p>
          <ul className="mt-1.5">
            {explanation.extraParts.map((part) => (
              <li
                key={part.id}
                className="border-b border-line py-2 text-sm font-medium text-ink last:border-b-0"
              >
                {renderExtraPart(part, t, locale)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {rest.length > 0 ? (
        <details className="mt-1">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-ink-muted">
            {t("explain.details", { count: rest.length })}
          </summary>
          <ul className="flex flex-col gap-1.5">
            {rest.map((item, index) => (
              <Sentence key={`${index}-${item.key}`} item={item} />
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
