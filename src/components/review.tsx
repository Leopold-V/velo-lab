"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import type { Identification } from "@/domain/identification";
import { matchIdentification, type MatchResult } from "@/domain/matching";
import type { Catalog, Component, Slot } from "@/domain/schemas";

const EYEBROW = "font-mono text-xs uppercase tracking-[0.12em] text-ink-muted";

const SLOT_LABELS: Record<Slot, string> = {
  wheelset: "Wheelset",
  tires: "Tires",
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
  pedals: "Pedals",
};

/**
 * Simulated VLM output on the demo SRAM Force AXS bike, until photo onboarding lands
 * (SPEC §6.1). Deliberately realistic: most parts read cleanly, the tire width is a
 * "likely", and the cassette range could not be read, so matching stays ambiguous and
 * the rider is asked. All displayed parts come from the catalog via matching.
 */
const DEMO_IDENTIFICATIONS: Identification[] = [
  {
    slot: "rearDerailleur",
    brand: "SRAM",
    model: "Force AXS",
    modelCode: "RD-FRC-E-E1",
    speeds: 12,
    confidence: "high",
    evidence: "'FORCE' text on derailleur body",
  },
  {
    slot: "wheelset",
    brand: "Zipp",
    model: "303 S",
    modelCode: null,
    speeds: null,
    confidence: "high",
    evidence: "'303 S' decal on rim",
  },
  {
    slot: "tires",
    brand: "Continental",
    model: "Grand Prix 5000 S TR 28",
    modelCode: null,
    speeds: null,
    confidence: "medium",
    evidence: "sidewall text partly hidden by the fork",
  },
  {
    slot: "cassette",
    brand: "SRAM",
    model: "Force XG-1270",
    modelCode: null,
    speeds: 12,
    confidence: "low",
    evidence: "range markings not readable at this angle",
  },
  {
    slot: "crankset",
    brand: "SRAM",
    model: "Force 48/35",
    modelCode: null,
    speeds: 12,
    confidence: "high",
    evidence: "'48/35' printed on chainring",
  },
  {
    slot: "saddle",
    brand: "Fizik",
    model: "Vento Argo R5",
    modelCode: null,
    speeds: null,
    confidence: "high",
    evidence: "'VENTO ARGO' on saddle side",
  },
  {
    slot: "handlebar",
    brand: "Ritchey",
    model: "Comp Streem",
    modelCode: null,
    speeds: null,
    confidence: "medium",
    evidence: "'COMP STREEM' near the stem clamp",
  },
  {
    slot: "pedals",
    brand: "Shimano",
    model: "105",
    modelCode: "PD-R7000",
    speeds: null,
    confidence: "high",
    evidence: "'PD-R7000' engraved on pedal body",
  },
];

interface ReviewRow {
  identification: Identification;
  result: MatchResult;
  /** Every catalog part of the slot, ranked by matching score, for the Change selector. */
  alternatives: Component[];
}

function badgeFor(
  row: ReviewRow,
  chosen: Component | undefined,
): { label: string; className: string } {
  if (!chosen || row.result.status !== "match") {
    return { label: "Not sure", className: "text-warning" };
  }
  return row.identification.confidence === "high"
    ? { label: "Sure", className: "text-positive" }
    : { label: "Likely", className: "text-warning" };
}

function ambiguityQuestion(row: ReviewRow): string | null {
  if (row.result.status !== "ambiguous") return null;
  const [first, second] = row.result.candidates;
  if (!first || !second) return "Not sure which one this is.";
  return `Not sure: ${first.component.model} or ${second.component.model}?`;
}

export function Review({ catalog }: { catalog: Catalog }) {
  const rows = useMemo<ReviewRow[]>(
    () =>
      DEMO_IDENTIFICATIONS.map((identification) => ({
        identification,
        result: matchIdentification(identification, catalog),
        alternatives: matchIdentification(identification, catalog, {
          minScore: 0,
          limit: 50,
        }).candidates.map((candidate) => candidate.component),
      })),
    [catalog],
  );

  const [chosenIds, setChosenIds] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      rows.flatMap((row) =>
        row.result.candidates[0]
          ? [[row.identification.slot, row.result.candidates[0].component.id]]
          : [],
      ),
    ),
  );
  const [changingSlot, setChangingSlot] = useState<Slot | null>(null);
  const [closeUpSlot, setCloseUpSlot] = useState<Slot | null>(null);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col bg-ground">
      <header className="flex h-14 items-center gap-3 border-b border-line bg-surface px-4">
        <Link
          href="/"
          aria-label="Back to garage"
          className="flex h-11 w-11 items-center justify-center text-xl text-ink"
        >
          ‹
        </Link>
        <p className="font-semibold text-ink">Add my bike</p>
        <p className={`${EYEBROW} ml-auto`}>Step 2 / 3</p>
      </header>

      <main className="flex-1 px-4 pb-6 pt-4">
        <div className="flex h-44 items-center justify-center rounded-xl bg-surface-sunken">
          <p className="text-sm text-ink-muted">Your bike photo · drive side</p>
        </div>

        <h1 className="mt-6 font-display text-3xl font-bold tracking-tight text-ink">
          We found {rows.length} parts
        </h1>
        <p className="mt-2 text-ink-body">
          Check each one. Tap Change if we got it wrong — your bike, your call.
        </p>

        <ul className="mt-6">
          {rows.map((row) => {
            const slot = row.identification.slot;
            const chosen = row.alternatives.find((part) => part.id === chosenIds[slot]);
            const badge = badgeFor(row, chosen);
            const question = ambiguityQuestion(row);
            const read = row.identification.modelCode ?? row.identification.model;
            const ambiguous = row.result.status === "ambiguous";
            return (
              <li
                key={slot}
                className={
                  ambiguous
                    ? "mb-3 rounded-lg border border-line bg-surface p-4"
                    : "border-b border-line py-4"
                }
              >
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className={EYEBROW}>
                      {SLOT_LABELS[slot]}
                      {read ? ` · read “${read}”` : ""}
                    </p>
                    <p className="mt-1 font-semibold text-ink">
                      {chosen ? `${chosen.brand} ${chosen.model}` : "No catalog match yet"}
                    </p>
                    {question ? (
                      <p className="mt-1 text-sm text-warning">
                        <span aria-hidden="true">⚠ </span>
                        {question}
                      </p>
                    ) : (
                      <p className={`mt-1 text-sm font-medium ${badge.className}`}>{badge.label}</p>
                    )}
                  </div>
                  {ambiguous ? (
                    <button
                      type="button"
                      onClick={() => setCloseUpSlot(closeUpSlot === slot ? null : slot)}
                      aria-expanded={closeUpSlot === slot}
                      className="flex h-11 shrink-0 items-center rounded-md bg-ink px-4 text-sm font-semibold text-surface"
                    >
                      Close-up
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setChangingSlot(changingSlot === slot ? null : slot)}
                      aria-expanded={changingSlot === slot}
                      className="flex h-11 shrink-0 items-center rounded-md border border-line bg-surface px-4 text-sm font-medium text-ink"
                    >
                      Change
                    </button>
                  )}
                </div>

                {closeUpSlot === slot && (
                  <p className="mt-3 text-sm text-ink-body">
                    A close-up of the {SLOT_LABELS[slot].toLowerCase()} markings would settle it.
                    Photo upload arrives with onboarding; for now, pick the right one below.
                  </p>
                )}

                {(changingSlot === slot || (ambiguous && closeUpSlot === slot)) && (
                  <fieldset className="mt-3">
                    <legend className="sr-only">
                      Choose the {SLOT_LABELS[slot].toLowerCase()}
                    </legend>
                    <div className="flex flex-col gap-2">
                      {(ambiguous
                        ? row.result.candidates.map((c) => c.component)
                        : row.alternatives.slice(0, 6)
                      ).map((part) => (
                        <label
                          key={part.id}
                          className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm ${
                            chosenIds[slot] === part.id
                              ? "border-2 border-signal bg-signal-tint text-ink"
                              : "border-line bg-surface text-ink-body"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`part-${slot}`}
                            value={part.id}
                            checked={chosenIds[slot] === part.id}
                            onChange={() =>
                              setChosenIds((current) => ({ ...current, [slot]: part.id }))
                            }
                            className="h-4 w-4 shrink-0"
                          />
                          <span className="flex-1">
                            {part.brand} {part.model}
                          </span>
                          <span className="font-mono text-[13px]">{part.weightGrams} g</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
              </li>
            );
          })}
        </ul>
      </main>

      <footer className="sticky bottom-0 border-t border-line bg-ground px-4 py-4">
        <Link
          href="/"
          className="flex h-12 items-center justify-center rounded-md bg-ink font-semibold text-surface"
        >
          Looks right — open my garage
        </Link>
      </footer>
    </div>
  );
}
