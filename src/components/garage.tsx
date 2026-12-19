"use client";

import { useMemo, useState } from "react";
import { resolvePart, swapPart } from "@/domain/bike-parts";
import { checkSwap } from "@/domain/compatibility/check-swap";
import { DEMO_BIKE } from "@/domain/demo-bike";
import { formatEur, formatKg } from "@/domain/format";
import type { Bike, Catalog, Slot } from "@/domain/schemas";
import { SLOTS } from "@/domain/schemas";
import { computeBikeTotals, computeSwapDelta } from "@/domain/totals";
import { BikeStage, type StageMarker } from "./bike-stage";
import { PartRow } from "./part-row";
import { SwapCard } from "./swap-card";
import { TotalsBar } from "./totals-bar";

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

/** Marker positions on the stage drawing, in percent (drive side, front wheel right). */
const MARKER_POSITIONS: Record<Slot, { x: number; y: number }> = {
  wheelset: { x: 76.5, y: 73 },
  tires: { x: 13, y: 58 },
  cassette: { x: 23.5, y: 73 },
  chain: { x: 33, y: 66 },
  crankset: { x: 41.9, y: 73 },
  rearDerailleur: { x: 28.5, y: 81 },
  frontDerailleur: { x: 40, y: 63 },
  shifters: { x: 77, y: 30 },
  brakes: { x: 68, y: 47 },
  handlebar: { x: 73.5, y: 22 },
  stem: { x: 69.5, y: 29 },
  seatpost: { x: 35, y: 32 },
  saddle: { x: 34, y: 24 },
  pedals: { x: 45.5, y: 81.5 },
};

interface GarageProps {
  catalog: Catalog;
}

/**
 * Garage view (SPEC §6.2/6.3): bike stage with numbered markers, part list, swap panel with
 * catalog alternatives and compatibility, pinned totals bar. Demo bike until photo onboarding.
 */
export function Garage({ catalog }: GarageProps) {
  const [bike, setBike] = useState<Bike>(DEMO_BIKE);
  const [activeSlot, setActiveSlot] = useState<Slot>("wheelset");
  const [previewId, setPreviewId] = useState<string | null>(null);

  const totals = useMemo(() => computeBikeTotals(bike, catalog), [bike, catalog]);
  const previewBike = previewId ? swapPart(bike, activeSlot, previewId) : null;
  const previewTotals = previewBike ? computeBikeTotals(previewBike, catalog) : null;

  const slotsOnBike = SLOTS.filter((slot) => bike.parts[slot] !== undefined);
  const markers: StageMarker[] = slotsOnBike.map((slot, i) => ({
    slot,
    index: i + 1,
    label: SLOT_LABELS[slot],
    ...MARKER_POSITIONS[slot],
  }));

  const current = resolvePart(bike, catalog, activeSlot);
  const currentComponent = current.kind === "component" ? current.component : undefined;
  const alternatives = catalog
    .filter((c) => c.slot === activeSlot && c.id !== currentComponent?.id)
    .map((component) => ({
      component,
      delta: computeSwapDelta(currentComponent, component),
      check: checkSwap(bike, catalog, activeSlot, component),
    }))
    .sort((a, b) => {
      const rank = (s: string) => (s === "incompatible" ? 1 : 0);
      return (
        rank(a.check.status) - rank(b.check.status) ||
        a.component.weightGrams - b.component.weightGrams
      );
    });

  function selectSlot(slot: Slot) {
    setActiveSlot(slot);
    setPreviewId(null);
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-32 sm:px-10">
      <header className="flex items-baseline justify-between gap-4 border-b border-line py-4">
        <p className="font-display text-lg font-bold tracking-tight">VELO LAB</p>
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
          Digital garage
        </p>
      </header>

      <div className="py-6">
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
          Garage · demo bike
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {bike.name}
        </h1>
        <p className="mt-2 max-w-2xl text-ink-body">
          Tap a marker or a part, then try any catalog alternative before you spend a euro. Weights
          and prices come from the catalog, compatibility from tested rules.
        </p>
        <p className="mt-3 font-mono text-sm text-ink-muted">
          {totals.identifiedCount} parts identified · {formatKg(totals.weightGrams)} ·{" "}
          {formatEur(totals.valueEur)} list value
          {totals.unidentifiedSlots.length > 0
            ? ` · ${totals.unidentifiedSlots.length} unknown, excluded from totals`
            : ""}
        </p>
      </div>

      <BikeStage markers={markers} activeSlot={activeSlot} onSelect={selectSlot} />

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <section aria-label="Parts">
          <h2 className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
            Parts on this bike
          </h2>
          <ul className="mt-2">
            {slotsOnBike.map((slot, i) => {
              const resolved = resolvePart(bike, catalog, slot);
              const part = bike.parts[slot];
              return (
                <PartRow
                  key={slot}
                  index={i + 1}
                  slotLabel={SLOT_LABELS[slot]}
                  component={resolved.kind === "component" ? resolved.component : undefined}
                  unknownLabel={part && "unknown" in part ? (part.label ?? "Unknown") : undefined}
                  active={slot === activeSlot}
                  onSelect={() => selectSlot(slot)}
                />
              );
            })}
          </ul>
        </section>

        <section aria-label="Swap alternatives">
          <h2 className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
            Swap · {SLOT_LABELS[activeSlot]}
          </h2>
          <p className="mt-2 text-sm text-ink-body">
            {currentComponent
              ? `Currently: ${currentComponent.brand} ${currentComponent.model}.`
              : "This part is not identified yet, so deltas are shown from zero."}{" "}
            Alternatives from the catalog, lightest first.
          </p>
          <ul className="mt-3 flex flex-col gap-3">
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
            <p className="mt-3 text-sm text-ink-muted">No catalog alternative for this slot yet.</p>
          ) : null}
        </section>
      </div>

      <TotalsBar
        currentGrams={totals.weightGrams}
        previewGrams={previewTotals ? previewTotals.weightGrams : null}
        onApply={() => {
          if (previewBike) setBike(previewBike);
          setPreviewId(null);
        }}
        onReset={() => setPreviewId(null)}
      />
    </div>
  );
}
