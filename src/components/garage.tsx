"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { resolvePart, swapPart } from "@/domain/bike-parts";
import { checkSwap } from "@/domain/compatibility/check-swap";
import { DEMO_BIKE } from "@/domain/demo-bike";
import { explainSwap } from "@/domain/explanations";
import type { PartPosition } from "@/domain/identification";
import { resolveMarkerPosition } from "@/domain/marker-positions";
import { rotorMountSchema, type Bike, type Catalog, type Slot } from "@/domain/schemas";
import { computeBikeTotals, computeSwapDelta } from "@/domain/totals";
import { BikeStage, type StageMarker } from "./bike-stage";
import { PartRow } from "./part-row";
import { SwapCard } from "./swap-card";
import { SwapExplanation } from "./swap-explanation";
import { TotalsBar } from "./totals-bar";
import { useI18n, type MessageKey } from "@/lib/i18n";
import { AddBikeLink, SiteHeader } from "./site-header";
import { SLOT_LABEL_KEYS } from "./slot-labels";
import { clearSavedGarage, loadSavedGarage, saveGarage } from "@/lib/storage";

/** Five stage markers as in the mockup for the demo bike; a saved bike marks every part. */
const DEMO_MARKER_SLOTS: Slot[] = ["wheelset", "cassette", "crankset", "saddle", "handlebar"];

const GROUPS: { labelKey: MessageKey; slots: Slot[] }[] = [
  {
    labelKey: "group.drivetrain" as MessageKey,
    slots: [
      "crankset",
      "cassette",
      "chain",
      "rearDerailleur",
      "frontDerailleur",
      "shifters",
      "brakes",
      "pedals",
    ],
  },
  { labelKey: "group.wheels" as MessageKey, slots: ["wheelset", "tires"] },
  { labelKey: "group.cockpit" as MessageKey, slots: ["handlebar", "stem", "seatpost", "saddle"] },
];

type SortMode = "perGram" | "lightest" | "cheapest";
const SORTS: { id: SortMode; labelKey: MessageKey }[] = [
  { id: "perGram", labelKey: "swap.sortPerGram" as MessageKey },
  { id: "lightest", labelKey: "swap.sortLightest" as MessageKey },
  { id: "cheapest", labelKey: "swap.sortCheapest" as MessageKey },
];

const EYEBROW = "font-mono text-xs uppercase tracking-[0.12em] text-ink-muted";

interface GarageProps {
  catalog: Catalog;
}

/**
 * Garage + swap, realigned on visual direction A mockup (desktop p.1, mobile p.4):
 * header nav, garage column with stage and grouped parts, swap panel right, totals bar.
 * Demo bike (SRAM Force AXS from the catalog) until photo onboarding.
 */
export function Garage({ catalog }: GarageProps) {
  const { t } = useI18n();
  // Saved garage from localStorage (external store; server snapshot is null = demo bike).
  const savedGarage = useSyncExternalStore(
    () => () => {},
    loadSavedGarage,
    () => null,
  );
  const [bikeOverride, setBikeOverride] = useState<Bike | null>(null);
  const [resetDone, setResetDone] = useState(false);
  const isSavedBike = !resetDone && savedGarage !== null;
  const bike = bikeOverride ?? (isSavedBike ? savedGarage.bike : DEMO_BIKE);
  const setBike = setBikeOverride;
  const photoDataUrl = isSavedBike ? savedGarage.photoDataUrl : undefined;
  const [activeSlot, setActiveSlot] = useState<Slot | null>("wheelset");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [sort, setSort] = useState<SortMode>("perGram");
  // Below lg the swap panel is a bottom sheet (mockup MobileSwap) that only opens when the rider
  // picks a part; from lg up it is the always-visible right column and this flag is ignored.
  const [sheetOpen, setSheetOpen] = useState(false);
  const sheetTitleRef = useRef<HTMLHeadingElement>(null);

  const totals = useMemo(() => computeBikeTotals(bike, catalog), [bike, catalog]);
  const previewBike = previewId && activeSlot ? swapPart(bike, activeSlot, previewId) : null;
  const previewTotals = previewBike ? computeBikeTotals(previewBike, catalog) : null;

  const [markerOverrides, setMarkerOverrides] = useState<Partial<Record<Slot, PartPosition>>>({});
  const [markerPositionsReset, setMarkerPositionsReset] = useState(false);
  // Parts filled from the factory list, not seen on the photo: said once, clearly.
  const factoryCount = Object.values(bike.parts).filter(
    (part) => "factory" in part && part.factory === true,
  ).length;
  const markerSlots = isSavedBike ? (Object.keys(bike.parts) as Slot[]) : DEMO_MARKER_SLOTS;
  const markers: StageMarker[] = markerSlots.map((slot, i) => ({
    slot,
    index: i + 1,
    label: t(SLOT_LABEL_KEYS[slot]),
    position: resolveMarkerPosition(
      slot,
      isSavedBike && !markerPositionsReset ? savedGarage.markerPositions?.[slot] : undefined,
      markerOverrides[slot],
    ),
  }));
  const hasMarkerCorrections =
    Object.keys(markerOverrides).length > 0 ||
    (!markerPositionsReset &&
      isSavedBike &&
      Object.keys(savedGarage.markerPositions ?? {}).length > 0);

  function persistMarkerPositions(positions: Partial<Record<Slot, PartPosition>>) {
    if (!isSavedBike) return;
    saveGarage({ ...savedGarage, markerPositions: positions, savedAt: new Date().toISOString() });
  }
  const activeMarker = markers.find((m) => m.slot === activeSlot);

  const current = activeSlot ? resolvePart(bike, catalog, activeSlot) : null;
  const currentComponent = current?.kind === "component" ? current.component : undefined;
  const alternatives = activeSlot
    ? catalog
        .filter((c) => c.slot === activeSlot && c.id !== currentComponent?.id)
        .map((component) => ({
          component,
          delta: computeSwapDelta(currentComponent, component),
          check: checkSwap(bike, catalog, activeSlot, component),
        }))
        .sort((a, b) => {
          const rank = (s: string) => (s === "incompatible" ? 1 : 0);
          const byRank = rank(a.check.status) - rank(b.check.status);
          if (byRank !== 0) return byRank;
          const last = Number.POSITIVE_INFINITY;
          if (sort === "lightest") return a.component.weightGrams - b.component.weightGrams;
          if (sort === "cheapest")
            return (a.delta.swapCostEur ?? last) - (b.delta.swapCostEur ?? last);
          return (a.delta.eurPerGramSaved ?? last) - (b.delta.eurPerGramSaved ?? last);
        })
    : [];
  const selected = alternatives.find((a) => a.component.id === previewId);
  const buyUrl = selected?.component.sources[0]?.url;
  const selectedExplanation =
    selected && activeSlot
      ? explainSwap({
          bike,
          catalog,
          slot: activeSlot,
          candidate: selected.component,
          check: selected.check,
        })
      : null;

  function selectSlot(slot: Slot) {
    setActiveSlot(slot);
    setPreviewId(null);
    setSheetOpen(true);
  }

  function setRotorMount(value: string) {
    const parsed = rotorMountSchema.safeParse(value);
    const next: Bike = { ...bike, rotorMount: parsed.success ? parsed.data : undefined };
    setBike(next);
    if (isSavedBike) {
      saveGarage({ ...savedGarage, bike: next, savedAt: new Date().toISOString() });
    }
  }

  function closePanel() {
    setActiveSlot(null);
    setPreviewId(null);
    setSheetOpen(false);
  }

  // Mobile sheet: Escape closes it, focus moves into it, and the page behind doesn't scroll.
  useEffect(() => {
    if (!sheetOpen) return;
    const isSheet = !window.matchMedia("(min-width: 1024px)").matches;
    if (!isSheet) return;
    sheetTitleRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closePanel();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [sheetOpen]);

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      <SiteHeader active="garage">
        <AddBikeLink />
        {isSavedBike ? (
          <button
            type="button"
            onClick={() => {
              clearSavedGarage();
              setBike(null);
              setResetDone(true);
              setPreviewId(null);
            }}
            className="hidden h-11 items-center rounded-md px-3 text-sm font-medium text-ink-muted lg:flex"
          >
            {t("nav.resetGarage")}
          </button>
        ) : null}
        <button
          type="button"
          className="hidden h-11 items-center gap-2 rounded-md border border-line bg-ground px-3 text-sm font-medium text-ink md:flex"
        >
          {isSavedBike
            ? bike.name === "My bike"
              ? t("garage.myBike")
              : bike.name
            : t("nav.dailyDriver")}
          <span className="hidden lg:inline"> · {t("nav.road")}</span>
          <span aria-hidden="true">▾</span>
        </button>
      </SiteHeader>

      <div className="grid flex-1 grid-cols-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* Garage column */}
        <div className="flex min-h-0 flex-col px-4 py-6 sm:px-10 lg:py-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className={EYEBROW}>{t("garage.eyebrow")}</p>
              <h1 className="mt-0.5 font-display text-3xl font-bold leading-none tracking-tight lg:text-4xl">
                {isSavedBike
                  ? bike.name === "My bike"
                    ? t("garage.myBike")
                    : bike.name
                  : t("nav.dailyDriver")}
              </h1>
            </div>
            <ul className="flex flex-wrap gap-2" aria-label={t("stage.bike")}>
              {(isSavedBike
                ? [
                    t("garage.chipPhoto"),
                    t("garage.chipSaved"),
                    ...(factoryCount > 0 ? [t("garage.chipFactory", { count: factoryCount })] : []),
                  ]
                : [t("garage.chipDisc"), t("garage.chipSpeeds"), t("garage.chipAxle")]
              ).map((chip) => (
                <li
                  key={chip}
                  className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-[13px] text-ink-body"
                >
                  {chip}
                </li>
              ))}
              <li>
                {/* Rotors have no slot: the rider can set or correct them here (SPEC §7). */}
                <label className="relative flex items-center rounded-md border border-line bg-surface text-[13px] text-ink-body focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
                  <span className="sr-only">{t("review.rotorsTitle")}</span>
                  <select
                    value={bike.rotorMount ?? ""}
                    onChange={(event) => setRotorMount(event.target.value)}
                    className="h-full appearance-none bg-transparent py-1.5 pl-2.5 pr-7 outline-none"
                  >
                    <option value="centerlock">{t("garage.chipRotorsCenterlock")}</option>
                    <option value="6-bolt">{t("garage.chipRotors6Bolt")}</option>
                    <option value="">{t("garage.chipRotorsUnknown")}</option>
                  </select>
                  <span aria-hidden="true" className="pointer-events-none absolute right-2.5">
                    ▾
                  </span>
                </label>
              </li>
            </ul>
          </div>

          {/* Stage + drag hint share the flexible height: the hint keeps its own
              reserved row and the stage shrinks, so nothing overlaps the groups. */}
          <div className="mt-4 flex flex-col lg:min-h-0 lg:flex-1">
            <div className="lg:min-h-0 lg:flex-1">
              <BikeStage
                markers={markers}
                activeSlot={activeSlot}
                onSelect={selectSlot}
                photoDataUrl={photoDataUrl}
                onMarkerMove={
                  isSavedBike
                    ? (slot, position) =>
                        setMarkerOverrides((current) => ({ ...current, [slot]: position }))
                    : undefined
                }
                onMarkerMoveEnd={
                  isSavedBike
                    ? (slot, position) => {
                        const positions = {
                          ...(markerPositionsReset ? {} : savedGarage.markerPositions),
                          ...markerOverrides,
                          [slot]: position,
                        };
                        setMarkerOverrides(positions);
                        persistMarkerPositions(positions);
                      }
                    : undefined
                }
              />
            </div>
            {isSavedBike ? (
              <div className="mt-1 flex min-h-11 shrink-0 flex-wrap items-center gap-x-3">
                <p className="text-sm text-ink-muted">{t("garage.dragHint")}</p>
                {hasMarkerCorrections ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMarkerOverrides({});
                      setMarkerPositionsReset(true);
                      persistMarkerPositions({});
                    }}
                    className="flex h-11 items-center rounded-md px-2 text-sm font-medium text-ink-muted"
                  >
                    {t("garage.resetMarkers")}
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Grouped parts */}
          <div className="mt-4 grid shrink-0 grid-cols-1 gap-x-10 gap-y-6 md:grid-cols-3 lg:mt-3 lg:gap-y-0">
            {GROUPS.map((group) => (
              <section key={group.labelKey} aria-label={t(group.labelKey)}>
                <h2 className={`${EYEBROW} border-b border-line pb-2 lg:pb-1`}>
                  {t(group.labelKey)}
                </h2>
                <ul>
                  {group.slots
                    .map((slot) => ({ slot, resolved: resolvePart(bike, catalog, slot) }))
                    .filter(
                      ({ slot, resolved }) =>
                        bike.parts[slot] !== undefined || resolved.kind === "included",
                    )
                    .map(({ slot, resolved }) => {
                      const part = bike.parts[slot];
                      // Brakes included in a shift-brake system are swapped with the levers.
                      const target = resolved.kind === "included" ? "shifters" : slot;
                      return (
                        <PartRow
                          key={slot}
                          slotLabel={t(SLOT_LABEL_KEYS[slot])}
                          component={resolved.kind === "component" ? resolved.component : undefined}
                          unknownLabel={
                            resolved.kind === "included"
                              ? t("part.includedInSystem")
                              : part && "manual" in part
                                ? `${part.brand} ${part.model} · ${t("part.manualBadge")}`
                                : part && "unknown" in part
                                  ? (part.label ?? t("part.unknown"))
                                  : undefined
                          }
                          weightLabel={
                            resolved.kind === "included" ? t("part.includedWeight") : undefined
                          }
                          factory={
                            resolved.kind !== "included" &&
                            part !== undefined &&
                            "factory" in part &&
                            part.factory === true
                          }
                          active={target === activeSlot}
                          onSelect={() => selectSlot(target)}
                        />
                      );
                    })}
                </ul>
              </section>
            ))}
          </div>
          <p className="mt-4 text-sm text-ink-muted lg:hidden">
            {t("garage.identified", { count: totals.identifiedCount })}
            {totals.unidentifiedSlots.length > 0
              ? ` · ${t("garage.unknownExcluded", { count: totals.unidentifiedSlots.length })}`
              : ""}
            {totals.unpricedSlots.length > 0 ? ` · ${t("garage.valuePricedOnly")}` : ""}.
          </p>
        </div>

        {/* Swap panel */}
        {activeSlot && sheetOpen ? (
          // Mobile only: dimmed garage behind the bottom sheet; tapping it closes the sheet.
          <div
            aria-hidden="true"
            onClick={closePanel}
            className="fixed inset-x-0 bottom-16 top-0 z-30 bg-ink/45 lg:hidden"
          />
        ) : null}
        {activeSlot ? (
          <aside
            aria-label={t("swap.alternatives")}
            role="dialog"
            aria-modal={sheetOpen ? true : undefined}
            className={`${
              sheetOpen
                ? "fixed inset-x-0 bottom-16 top-24 z-40 flex flex-col rounded-t-xl px-4 pb-4 pt-2 sm:px-8"
                : "hidden"
            } min-h-0 bg-surface lg:static lg:z-auto lg:flex lg:flex-col lg:rounded-none lg:border-l lg:border-line lg:px-8 lg:py-4`}
          >
            {/* Sheet handle (mobile only, decorative) */}
            <div
              aria-hidden="true"
              className="mx-auto mb-2 h-1 w-10 shrink-0 rounded-pill bg-line lg:hidden"
            />
            <div className="flex shrink-0 items-start justify-between gap-3">
              <div>
                <p className={EYEBROW}>
                  {t("swap.eyebrow")} · {String(activeMarker?.index ?? 1).padStart(2, "0")}
                </p>
                <h2
                  ref={sheetTitleRef}
                  tabIndex={-1}
                  className="mt-0.5 font-display text-2xl font-bold leading-none tracking-tight outline-none lg:text-3xl"
                >
                  {t(SLOT_LABEL_KEYS[activeSlot])}
                </h2>
              </div>
              <button
                type="button"
                aria-label={t("swap.close")}
                onClick={closePanel}
                className="flex h-11 w-11 items-center justify-center rounded-md border border-line text-lg text-ink"
              >
                ×
              </button>
            </div>

            <div
              className="mt-3 flex shrink-0 flex-wrap gap-2"
              role="group"
              aria-label={t("swap.sortLabel")}
            >
              {SORTS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={sort === s.id}
                  onClick={() => setSort(s.id)}
                  className={
                    sort === s.id
                      ? "h-9 rounded-pill bg-ink px-3 text-[13px] font-medium text-surface"
                      : "h-9 rounded-pill border border-line px-3 text-[13px] text-ink"
                  }
                >
                  {t(s.labelKey)}
                </button>
              ))}
            </div>

            <div className="mt-3 min-h-0 flex-1 overflow-y-auto lg:pr-1">
              <ul className="flex flex-col gap-2.5">
                {alternatives.map(({ component, delta, check }) => (
                  <SwapCard
                    key={component.id}
                    component={component}
                    delta={delta}
                    check={check}
                    selected={previewId === component.id}
                    onSelect={() => setPreviewId(previewId === component.id ? null : component.id)}
                  />
                ))}
              </ul>
              {alternatives.length === 0 ? (
                <p className="mt-4 text-sm text-ink-muted lg:hidden">{t("swap.none")}</p>
              ) : null}

              {selectedExplanation ? (
                <SwapExplanation explanation={selectedExplanation} />
              ) : (
                <p className="mt-4 text-sm leading-relaxed text-ink-body">
                  {currentComponent
                    ? t("swap.explainCurrent", {
                        part: `${currentComponent.brand} ${currentComponent.model}`,
                      })
                    : t("swap.explainUnknown")}
                </p>
              )}
            </div>

            <div className="mt-4 flex shrink-0 gap-3 lg:mt-3">
              <button
                type="button"
                disabled={!previewBike}
                onClick={() => {
                  if (previewBike) setBike(previewBike);
                  setPreviewId(null);
                  setSheetOpen(false);
                }}
                className="h-12 flex-[1.3] whitespace-nowrap rounded-md bg-ink px-3 font-semibold text-surface disabled:opacity-40"
              >
                {t("swap.preview")}
              </button>
              {buyUrl ? (
                <a
                  href={buyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-12 flex-1 items-center justify-center rounded-md border border-ink px-4 font-semibold text-ink"
                >
                  {t("swap.whereToBuy")}
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="h-12 flex-1 rounded-md border border-ink px-4 font-semibold text-ink disabled:opacity-40"
                >
                  {t("swap.whereToBuy")}
                </button>
              )}
            </div>
          </aside>
        ) : null}
      </div>

      <TotalsBar
        currentGrams={totals.weightGrams}
        previewGrams={previewTotals ? previewTotals.weightGrams : null}
        swapCostEur={selected ? selected.delta.swapCostEur : null}
        valueEur={totals.valueEur}
        previewValueEur={
          previewTotals && selected?.delta.swapCostEur !== null && selected !== undefined
            ? previewTotals.valueEur
            : null
        }
        valueIsPartial={totals.unpricedSlots.length > 0}
        hasSelection={activeSlot !== null}
      />
    </div>
  );
}
