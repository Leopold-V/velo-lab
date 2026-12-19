"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import {
  compareParts,
  filterCatalog,
  resolveCompareParts,
  specEntries,
} from "@/domain/catalog-browse";
import { checkSwap } from "@/domain/compatibility/check-swap";
import { DEMO_BIKE } from "@/domain/demo-bike";
import { explainSwap, rankedReasonCodes } from "@/domain/explanations";
import { formatEur, formatEurPerGram, formatGrams } from "@/domain/format";
import type { Catalog, Component } from "@/domain/schemas";
import { renderExplanationItem } from "@/lib/explanation-text";
import { useI18n, type MessageKey } from "@/lib/i18n";
import { loadSavedGarage } from "@/lib/storage";
import { FitBadge } from "./fit-badge";
import { SiteHeader } from "./site-header";
import { SLOT_LABEL_KEYS } from "./slot-labels";

const EYEBROW = "font-mono text-xs uppercase tracking-[0.12em] text-ink-muted";

function specLabel(key: string, t: (key: MessageKey) => string): string {
  const messageKey = `spec.${key}` as MessageKey;
  const label = t(messageKey);
  return label === messageKey ? key : label;
}

function specValue(value: string, t: (key: MessageKey) => string): string {
  if (value === "true") return t("spec.yes");
  if (value === "false") return t("spec.no");
  return value;
}

export function ComparePage({ catalog }: { catalog: Catalog }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const savedGarage = useSyncExternalStore(
    () => () => {},
    loadSavedGarage,
    () => null,
  );
  const bike = savedGarage?.bike ?? DEMO_BIKE;
  const parts = useMemo(
    () => resolveCompareParts(catalog, searchParams.get("ids")),
    [catalog, searchParams],
  );
  const rows = useMemo(() => compareParts(parts), [parts]);
  const slot = parts[0]?.slot;
  const [query, setQuery] = useState("");

  const candidates = useMemo(() => {
    const pool = filterCatalog(catalog, { slot: slot ?? null, query, sort: "lightest" });
    return pool.filter((component) => !parts.some((part) => part.id === component.id)).slice(0, 8);
  }, [catalog, slot, query, parts]);

  function setIds(next: Component[]) {
    const ids = next.map((part) => part.id).join(",");
    router.replace(ids ? `/compare?ids=${ids}` : "/compare", { scroll: false });
  }

  const specKeys = [
    ...new Set(parts.flatMap((part) => specEntries(part).map((entry) => entry.key))),
  ];

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader active="compare">
        <Link
          href="/add"
          className="hidden h-11 items-center rounded-md px-3 text-sm font-medium text-ink-muted sm:flex"
        >
          {t("nav.addBike")}
        </Link>
      </SiteHeader>

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-10">
        <p className={EYEBROW}>
          {t("compare.eyebrow")}
          {slot ? ` · ${t(SLOT_LABEL_KEYS[slot])}` : ""}
        </p>
        <h1 className="mt-0.5 font-display text-3xl font-bold leading-none tracking-tight lg:text-4xl">
          {t("compare.title")}
        </h1>
        <p className="mt-2 max-w-3xl text-ink-body">{t("compare.intro")}</p>
        <p className="mt-1 text-sm text-ink-muted">
          {savedGarage ? t("catalog.fitSaved") : t("catalog.fitDemo")}
        </p>

        {parts.length === 0 ? (
          <p className="mt-6 rounded-lg border border-line bg-surface p-4 text-ink-body">
            {t("compare.empty")}{" "}
            <Link href="/catalog" className="font-semibold text-signal-ink underline">
              {t("nav.catalog")}
            </Link>
          </p>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse bg-surface">
              <thead>
                <tr className="border-y border-line text-left align-top">
                  <th scope="col" className="w-44 px-4 py-3">
                    <span className="sr-only">{t("compare.title")}</span>
                  </th>
                  {rows.map((row) => (
                    <th key={row.component.id} scope="col" className="px-4 py-3">
                      <p className="text-sm font-normal text-ink-muted">{row.component.brand}</p>
                      <p className="font-semibold text-ink">{row.component.model}</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {row.isLightest && parts.length > 1 ? (
                          <span className="rounded-sm bg-signal-tint px-1.5 py-0.5 text-[12px] font-semibold text-signal-ink">
                            {t("compare.lightest")}
                          </span>
                        ) : null}
                        {row.isCheapest && parts.length > 1 ? (
                          <span className="rounded-sm bg-signal-tint px-1.5 py-0.5 text-[12px] font-semibold text-signal-ink">
                            {t("compare.cheapest")}
                          </span>
                        ) : null}
                        {row.isBestPerGram ? (
                          <span className="rounded-sm bg-signal-tint px-1.5 py-0.5 text-[12px] font-semibold text-signal-ink">
                            {t("compare.bestPerGram")}
                          </span>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => setIds(parts.filter((part) => part.id !== row.component.id))}
                        className="mt-1 flex h-11 items-center text-sm font-medium text-ink-muted underline"
                      >
                        {t("compare.remove")}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="[&_td]:border-b [&_td]:border-line [&_td]:px-4 [&_td]:py-3 [&_th]:border-b [&_th]:border-line [&_th]:px-4 [&_th]:py-3">
                <tr>
                  <th scope="row" className="text-left text-sm font-medium text-ink-muted">
                    {t("compare.weight")}
                  </th>
                  {rows.map((row) => (
                    <td key={row.component.id} className="font-mono text-ink">
                      {formatGrams(row.component.weightGrams, locale)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="text-left text-sm font-medium text-ink-muted">
                    {t("compare.price")}
                  </th>
                  {rows.map((row) => (
                    <td key={row.component.id} className="font-mono text-ink">
                      {row.component.msrpEur !== undefined ? (
                        formatEur(row.component.msrpEur, locale)
                      ) : (
                        <span className="font-sans text-[13px] text-ink-muted">
                          {t("catalog.priceUnknown")}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="text-left text-sm font-medium text-ink-muted">
                    {t("compare.perGram")}
                  </th>
                  {rows.map((row) => (
                    <td key={row.component.id} className="font-mono text-ink">
                      {row.eurPerGramVsHeaviest !== null
                        ? formatEurPerGram(row.eurPerGramVsHeaviest, locale)
                        : "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="text-left text-sm font-medium text-ink-muted">
                    {t("compare.fit")}
                  </th>
                  {rows.map((row) => {
                    const check = checkSwap(bike, catalog, row.component.slot, row.component);
                    const codes = rankedReasonCodes(check);
                    const lead = explainSwap({
                      bike,
                      catalog,
                      slot: row.component.slot,
                      candidate: row.component,
                      check,
                    }).items[0];
                    return (
                      <td key={row.component.id}>
                        <FitBadge status={check.status} codes={codes} />
                        {lead ? (
                          <p className="mt-1 text-[13px] leading-snug text-ink-body">
                            {renderExplanationItem(lead, t, locale)}
                          </p>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
                {specKeys.map((key) => (
                  <tr key={key}>
                    <th scope="row" className="text-left text-sm font-medium text-ink-muted">
                      {specLabel(key, t)}
                    </th>
                    {parts.map((part) => {
                      const entry = specEntries(part).find((candidate) => candidate.key === key);
                      const unit = key.endsWith("Mm") ? " mm" : "";
                      return (
                        <td key={part.id} className="font-mono text-ink">
                          {entry ? `${specValue(entry.value, t)}${unit}` : "—"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr>
                  <th scope="row" className="text-left text-sm font-medium text-ink-muted">
                    {t("catalog.source")}
                  </th>
                  {parts.map((part) => (
                    <td key={part.id}>
                      <a
                        href={part.sources[0]?.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-11 items-center text-sm font-medium text-ink-muted underline"
                      >
                        {t("catalog.source")}
                      </a>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {parts.length < 3 ? (
          <section aria-label={t("compare.add")} className="mt-8">
            <h2 className="font-display text-xl font-bold tracking-tight">{t("compare.add")}</h2>
            <label className="sr-only" htmlFor="compare-search">
              {t("catalog.search")}
            </label>
            <input
              id="compare-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("catalog.searchPlaceholder")}
              className="mt-3 h-11 w-full max-w-md rounded-md border border-line bg-surface px-3 text-ink"
            />
            <ul className="mt-3 divide-y divide-line border-y border-line bg-surface px-4">
              {candidates.map((component) => (
                <li key={component.id} className="flex flex-wrap items-center gap-x-4 py-2">
                  <div className="min-w-56 flex-1">
                    <p className="text-sm text-ink-muted">
                      {component.brand} · {t(SLOT_LABEL_KEYS[component.slot])}
                    </p>
                    <p className="font-semibold text-ink">{component.model}</p>
                  </div>
                  <p className="font-mono text-ink">{formatGrams(component.weightGrams, locale)}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setIds([...parts, component]);
                      setQuery("");
                    }}
                    className="h-11 rounded-md border border-line px-3 text-sm font-medium text-ink"
                  >
                    {t("compare.add")}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <Link
          href="/catalog"
          className="mt-8 inline-flex h-11 items-center text-sm font-semibold text-signal-ink underline"
        >
          {t("compare.backCatalog")}
        </Link>
      </div>
    </div>
  );
}
