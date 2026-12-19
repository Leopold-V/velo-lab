"use client";

import Link from "next/link";

import { useMemo, useState, useSyncExternalStore } from "react";
import { resolvePart, swapPart } from "@/domain/bike-parts";
import { checkSwap } from "@/domain/compatibility/check-swap";
import { DEMO_BIKE } from "@/domain/demo-bike";
import type { Bike, Catalog, Slot } from "@/domain/schemas";
import { computeBikeTotals, computeSwapDelta } from "@/domain/totals";
import { BikeStage, type StageMarker } from "./bike-stage";
import { PartRow } from "./part-row";
import { SwapCard } from "./swap-card";
import { TotalsBar } from "./totals-bar";
import { clearSavedGarage, loadSavedGarage } from "@/lib/storage";

const SLOT_LABELS: Record<Slot, string> = {
  wheelset: "Wheelset",
  tires: "Tires (pair)",
  cassette: "Cassette",
  chain: "Chain",
  crankset: "Crankset",
  rearDerailleur: "Rear derailleur",
  frontDerailleur: "Front derailleur",
  shifters: "Shifters",
  brakes: "Brakes",
  handlebar: "Handlebar",
  stem: "Stem",
  seatpost: "Seatpost",
  saddle: "Saddle",
  pedals: "Pedals (pair)",
};

/** Five stage markers as in the mockup: wheels, cassette, crankset, saddle, cockpit. */
const MARKERS: { slot: Slot; x: number; y: number }[] = [
  { slot: "wheelset", x: 11, y: 42 },
  { slot: "cassette", x: 25.5, y: 82 },
  { slot: "crankset", x: 46, y: 86 },
  { slot: "saddle", x: 40, y: 14 },
  { slot: "handlebar", x: 80, y: 20 },
];

const GROUPS: { label: string; slots: Slot[] }[] = [
  {
    label: "Drivetrain",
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
  { label: "Wheels", slots: ["wheelset", "tires"] },
  { label: "Cockpit", slots: ["handlebar", "stem", "seatpost", "saddle"] },
];

type SortMode = "perGram" | "lightest" | "cheapest";
const SORTS: { id: SortMode; label: string }[] = [
  { id: "perGram", label: "€ per gram saved" },
  { id: "lightest", label: "Lightest" },
  { id: "cheapest", label: "Cheapest" },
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

  const totals = useMemo(() => computeBikeTotals(bike, catalog), [bike, catalog]);
  const previewBike = previewId && activeSlot ? swapPart(bike, activeSlot, previewId) : null;
  const previewTotals = previewBike ? computeBikeTotals(previewBike, catalog) : null;

  const markers: StageMarker[] = MARKERS.map((m, i) => ({
    ...m,
    index: i + 1,
    label: SLOT_LABELS[m.slot],
  }));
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

  function selectSlot(slot: Slot) {
    setActiveSlot(slot);
    setPreviewId(null);
  }

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      {/* Header */}
      <header className="flex h-14 shrink-0 items-center gap-8 border-b border-line bg-surface px-4 sm:px-10">
        <p className="font-display text-lg font-bold tracking-[0.18em]">VELO LAB</p>
        <nav aria-label="Main" className="hidden items-center gap-6 text-[15px] md:flex">
          <a
            href="#"
            aria-current="page"
            className="border-b-2 border-signal pb-0.5 font-medium text-ink"
          >
            Garage
          </a>
          <a href="#" className="text-ink-muted">
            Catalog
          </a>
          <a href="#" className="text-ink-muted">
            Compare
          </a>
        </nav>
        <Link
          href="/add"
          className="ml-auto hidden h-11 items-center rounded-md px-3 text-sm font-medium text-ink-muted sm:flex"
        >
          Add my bike
        </Link>
        {isSavedBike ? (
          <button
            type="button"
            onClick={() => {
              clearSavedGarage();
              setBike(null);
              setResetDone(true);
              setPreviewId(null);
            }}
            className="hidden h-11 items-center rounded-md px-3 text-sm font-medium text-ink-muted sm:flex"
          >
            Reset garage
          </button>
        ) : null}
        <button
          type="button"
          className="ml-auto flex h-11 items-center gap-2 rounded-md border border-line bg-ground px-3 text-sm font-medium text-ink sm:ml-0"
        >
          {isSavedBike ? bike.name : "Daily Driver"}
          <span className="hidden sm:inline"> · Road</span>
          <span aria-hidden="true">▾</span>
        </button>
      </header>

      <div className="grid flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* Garage column */}
        <div className="flex min-h-0 flex-col px-4 py-6 sm:px-10 lg:py-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className={EYEBROW}>My garage / 01</p>
              <h1 className="mt-0.5 font-display text-3xl font-bold leading-none tracking-tight lg:text-4xl">
                {isSavedBike ? bike.name : "Daily Driver"}
              </h1>
            </div>
            <ul className="flex gap-2" aria-label="Bike standards">
              {(isSavedBike
                ? ["Your photo", "Saved on this device"]
                : ["Disc", "12-speed", "12 × 142 mm"]
              ).map((chip) => (
                <li
                  key={chip}
                  className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-[13px] text-ink-body"
                >
                  {chip}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 lg:min-h-0 lg:flex-1">
            <BikeStage
              markers={markers}
              activeSlot={activeSlot}
              onSelect={selectSlot}
              photoDataUrl={photoDataUrl}
            />
          </div>

          {/* Grouped parts */}
          <div className="mt-4 grid shrink-0 gap-x-10 gap-y-6 md:grid-cols-3 lg:mt-3 lg:gap-y-0">
            {GROUPS.map((group) => (
              <section key={group.label} aria-label={group.label}>
                <h2 className={`${EYEBROW} border-b border-line pb-2 lg:pb-1`}>{group.label}</h2>
                <ul>
                  {group.slots
                    .filter((slot) => bike.parts[slot] !== undefined)
                    .map((slot) => {
                      const resolved = resolvePart(bike, catalog, slot);
                      const part = bike.parts[slot];
                      return (
                        <PartRow
                          key={slot}
                          slotLabel={SLOT_LABELS[slot]}
                          component={resolved.kind === "component" ? resolved.component : undefined}
                          unknownLabel={
                            part && "unknown" in part ? (part.label ?? "Unknown") : undefined
                          }
                          active={slot === activeSlot}
                          onSelect={() => selectSlot(slot)}
                        />
                      );
                    })}
                </ul>
              </section>
            ))}
          </div>
          <p className="mt-4 text-sm text-ink-muted lg:hidden">
            {totals.identifiedCount} parts identified from the catalog
            {totals.unidentifiedSlots.length > 0
              ? ` · ${totals.unidentifiedSlots.length} unknown, excluded from totals`
              : ""}
            {totals.unpricedSlots.length > 0 ? " · bike value covers priced parts only" : ""}.
          </p>
        </div>

        {/* Swap panel */}
        {activeSlot ? (
          <aside
            aria-label="Swap alternatives"
            className="flex min-h-0 flex-col border-t border-line bg-surface px-4 py-6 sm:px-8 lg:border-l lg:border-t-0 lg:py-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className={EYEBROW}>
                  Swap · {String(activeMarker?.index ?? 1).padStart(2, "0")}
                </p>
                <h2 className="mt-0.5 font-display text-2xl font-bold leading-none tracking-tight lg:text-3xl">
                  {SLOT_LABELS[activeSlot]}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close swap panel"
                onClick={() => {
                  setActiveSlot(null);
                  setPreviewId(null);
                }}
                className="flex h-11 w-11 items-center justify-center rounded-md border border-line text-lg text-ink"
              >
                ×
              </button>
            </div>

            <div
              className="mt-3 flex shrink-0 flex-wrap gap-2"
              role="group"
              aria-label="Sort alternatives"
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
                  {s.label}
                </button>
              ))}
            </div>

            <div className="mt-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1">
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
                <p className="mt-4 text-sm text-ink-muted lg:hidden">
                  No catalog alternative for this slot yet.
                </p>
              ) : null}

              <p className="mt-4 text-sm leading-relaxed text-ink-body">
                {selected
                  ? selected.check.status === "incompatible"
                    ? `The ${selected.component.brand} ${selected.component.model} does not fit this bike — the rules above say why, before you spend anything.`
                    : `Compatibility for the ${selected.component.brand} ${selected.component.model} is checked by tested rules against your frame and current parts, not guessed. Weights and prices come from the catalog sources.`
                  : currentComponent
                    ? `Currently: ${currentComponent.brand} ${currentComponent.model}. Pick an alternative to preview the weight and cost change.`
                    : "This part is not identified yet, so alternatives are shown without a weight delta."}
              </p>
            </div>

            <div className="mt-4 flex shrink-0 gap-3 lg:mt-3">
              <button
                type="button"
                disabled={!previewBike}
                onClick={() => {
                  if (previewBike) setBike(previewBike);
                  setPreviewId(null);
                }}
                className="h-12 flex-1 rounded-md bg-ink px-4 font-semibold text-surface disabled:opacity-40"
              >
                Preview on my bike
              </button>
              {buyUrl ? (
                <a
                  href={buyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-12 flex-1 items-center justify-center rounded-md border border-ink px-4 font-semibold text-ink"
                >
                  Where to buy
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="h-12 flex-1 rounded-md border border-ink px-4 font-semibold text-ink disabled:opacity-40"
                >
                  Where to buy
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
