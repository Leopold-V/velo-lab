"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import {
  catalogBrands,
  filterCatalog,
  type CatalogCategory,
  type CatalogSort,
} from "@/domain/catalog-browse";
import { checkSwap } from "@/domain/compatibility/check-swap";
import { DEMO_BIKE } from "@/domain/demo-bike";
import { formatEur, formatGrams } from "@/domain/format";
import { SLOTS, type Catalog as CatalogData, type Slot } from "@/domain/schemas";
import { useI18n, type MessageKey } from "@/lib/i18n";
import { loadSavedGarage } from "@/lib/storage";
import { FitBadge } from "./fit-badge";
import { SiteHeader } from "./site-header";
import { SLOT_LABEL_KEYS } from "./slot-labels";

const EYEBROW = "font-mono text-xs uppercase tracking-[0.12em] text-ink-muted";
const CATEGORIES: { id: CatalogCategory | null; labelKey: MessageKey }[] = [
  { id: null, labelKey: "catalog.allCategories" },
  { id: "drivetrain", labelKey: "group.drivetrain" },
  { id: "wheels", labelKey: "group.wheels" },
  { id: "cockpit", labelKey: "group.cockpit" },
];
const SORTS: { id: CatalogSort; labelKey: MessageKey }[] = [
  { id: "lightest", labelKey: "catalog.sortLightest" },
  { id: "heaviest", labelKey: "catalog.sortHeaviest" },
  { id: "cheapest", labelKey: "catalog.sortCheapest" },
  { id: "priciest", labelKey: "catalog.sortPriciest" },
  { id: "brand", labelKey: "catalog.sortBrand" },
];

export function CatalogPage({ catalog }: { catalog: CatalogData }) {
  const { t, locale } = useI18n();
  const savedGarage = useSyncExternalStore(
    () => () => {},
    loadSavedGarage,
    () => null,
  );
  const bike = savedGarage?.bike ?? DEMO_BIKE;
  const [category, setCategory] = useState<CatalogCategory | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [brand, setBrand] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<CatalogSort>("lightest");
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const brands = useMemo(() => catalogBrands(catalog), [catalog]);
  const results = useMemo(
    () => filterCatalog(catalog, { category, slot, brand, query, sort }),
    [catalog, category, slot, brand, query, sort],
  );
  const selectedSlot = selected.length
    ? catalog.find((component) => component.id === selected[0])?.slot
    : undefined;

  function toggleCompare(id: string, partSlot: Slot) {
    setNotice(null);
    if (selected.includes(id)) {
      setSelected(selected.filter((candidate) => candidate !== id));
    } else if (selectedSlot && selectedSlot !== partSlot) {
      setSelected([id]);
      setNotice(t("catalog.compareSameSlot"));
    } else if (selected.length < 3) {
      setSelected([...selected, id]);
    }
  }

  const chip = (active: boolean) =>
    active
      ? "h-9 shrink-0 rounded-pill bg-ink px-3 text-[13px] font-medium text-surface"
      : "h-9 shrink-0 rounded-pill border border-line bg-surface px-3 text-[13px] text-ink";

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      <SiteHeader active="catalog">
        <Link
          href="/add"
          className="hidden h-11 items-center rounded-md px-3 text-sm font-medium text-ink-muted sm:flex"
        >
          {t("nav.addBike")}
        </Link>
      </SiteHeader>

      <div className="flex min-h-0 flex-1 flex-col px-4 py-6 sm:px-10 lg:py-4">
        <p className={EYEBROW}>{t("catalog.eyebrow")}</p>
        <h1 className="mt-0.5 font-display text-3xl font-bold leading-none tracking-tight lg:text-4xl">
          {t("catalog.title")}
        </h1>
        <p className="mt-2 max-w-3xl text-ink-body">
          {t("catalog.intro", { count: catalog.length })}
        </p>
        <p className="mt-1 text-sm text-ink-muted">
          {savedGarage ? t("catalog.fitSaved") : t("catalog.fitDemo")}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="catalog-search">
            {t("catalog.search")}
          </label>
          <input
            id="catalog-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("catalog.searchPlaceholder")}
            className="h-11 w-full min-w-56 flex-1 rounded-md border border-line bg-surface px-3 text-ink sm:w-72 sm:flex-none"
          />
          <label className="sr-only" htmlFor="catalog-brand">
            {t("catalog.brand")}
          </label>
          <select
            id="catalog-brand"
            value={brand ?? ""}
            onChange={(event) => setBrand(event.target.value || null)}
            className="h-11 rounded-md border border-line bg-surface px-3 text-ink"
          >
            <option value="">{t("catalog.allBrands")}</option>
            {brands.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="catalog-sort">
            {t("catalog.sort")}
          </label>
          <select
            id="catalog-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value as CatalogSort)}
            className="h-11 rounded-md border border-line bg-surface px-3 text-ink"
          >
            {SORTS.map((option) => (
              <option key={option.id} value={option.id}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
        </div>

        <div
          className="mt-3 flex gap-2 overflow-x-auto pb-1"
          role="group"
          aria-label={t("catalog.title")}
        >
          {CATEGORIES.map((item) => (
            <button
              key={item.labelKey}
              type="button"
              aria-pressed={category === item.id && slot === null}
              onClick={() => {
                setCategory(item.id);
                setSlot(null);
              }}
              className={chip(category === item.id && slot === null)}
            >
              {t(item.labelKey)}
            </button>
          ))}
          {SLOTS.map((candidate) => (
            <button
              key={candidate}
              type="button"
              aria-pressed={slot === candidate}
              onClick={() => setSlot(slot === candidate ? null : candidate)}
              className={chip(slot === candidate)}
            >
              {t(SLOT_LABEL_KEYS[candidate])}
            </button>
          ))}
        </div>

        <p className="mt-2 text-sm text-ink-muted" role="status">
          {t("catalog.results", { count: results.length })}
          {notice ? ` · ${notice}` : ""}
        </p>

        <div className="mt-2 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          {results.length === 0 ? (
            <p className="py-8 text-ink-muted">{t("catalog.none")}</p>
          ) : (
            <ul className="divide-y divide-line border-y border-line bg-surface px-4">
              {results.map((component) => {
                const check = checkSwap(bike, catalog, component.slot, component);
                const codes = check.results
                  .filter((result) => result.status !== "ok" && result.code)
                  .map((result) => result.code as string);
                const isSelected = selected.includes(component.id);
                return (
                  <li
                    key={component.id}
                    className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3"
                  >
                    <div className="min-w-56 flex-1">
                      <p className="text-sm text-ink-muted">
                        {component.brand} · {t(SLOT_LABEL_KEYS[component.slot])}
                      </p>
                      <p className="font-semibold text-ink">{component.model}</p>
                      <FitBadge
                        status={check.status}
                        codes={codes}
                        checked={check.results.length > 0}
                      />
                    </div>
                    <p className="font-mono text-ink">
                      {formatGrams(component.weightGrams, locale)}
                    </p>
                    <p className="w-28 text-right font-mono text-ink">
                      {component.msrpEur !== undefined ? (
                        formatEur(component.msrpEur, locale)
                      ) : (
                        <span className="font-sans text-[13px] text-ink-muted">
                          {t("catalog.priceUnknown")}
                        </span>
                      )}
                    </p>
                    <a
                      href={component.sources[0]?.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex h-11 items-center rounded-md px-2 text-sm font-medium text-ink-muted underline"
                    >
                      {t("catalog.source")}
                    </a>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={`${isSelected ? t("catalog.compareRemove") : t("catalog.compareAdd")} · ${component.brand} ${component.model}`}
                      onClick={() => toggleCompare(component.id, component.slot)}
                      className={
                        isSelected
                          ? "h-11 rounded-md border-2 border-signal bg-signal-tint px-3 text-sm font-semibold text-ink"
                          : "h-11 rounded-md border border-line px-3 text-sm font-medium text-ink"
                      }
                    >
                      {t("catalog.compareAdd")}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {selected.length > 0 ? (
        <div className="flex shrink-0 flex-wrap items-center gap-3 border-t border-line bg-invert-surface px-4 py-3 text-on-invert sm:px-10">
          <p className="font-mono text-sm">{t("catalog.compareBar", { count: selected.length })}</p>
          <p className="min-w-0 flex-1 truncate text-sm text-on-invert-muted">
            {selected
              .map((id) => {
                const part = catalog.find((component) => component.id === id);
                return part ? `${part.brand} ${part.model}` : id;
              })
              .join(" · ")}
          </p>
          <Link
            href={`/compare?ids=${selected.join(",")}`}
            className="flex h-11 items-center rounded-md bg-signal px-4 font-semibold text-on-invert"
          >
            {t("catalog.compareGo")}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
