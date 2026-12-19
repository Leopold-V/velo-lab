"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";

import { DEMO_IDENTIFICATIONS } from "@/domain/demo-identifications";
import type { PendingIdentification } from "@/domain/garage-storage";
import type { Identification } from "@/domain/identification";
import { matchIdentification, type MatchResult } from "@/domain/matching";
import type { Bike, Catalog, Component, Slot } from "@/domain/schemas";
import { clearPendingIdentification, loadPendingIdentification, saveGarage } from "@/lib/storage";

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
  const router = useRouter();
  // Pending result from the upload step; standalone /review falls back to labelled demo data.
  const [saveError, setSaveError] = useState<string | null>(null);
  // Browser storage is an external store: server snapshot is null, client reads sessionStorage.
  const pending = useSyncExternalStore<PendingIdentification | null>(
    () => () => {},
    loadPendingIdentification,
    () => null,
  );
  const identifications = pending?.identifications ?? DEMO_IDENTIFICATIONS;
  const demo = pending ? pending.demo : true;
  const rows = useMemo<ReviewRow[]>(
    () =>
      identifications.map((identification) => ({
        identification,
        result: matchIdentification(identification, catalog),
        alternatives: matchIdentification(identification, catalog, {
          minScore: 0,
          limit: 50,
        }).candidates.map((candidate) => candidate.component),
      })),
    [catalog, identifications],
  );

  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const chosenIds: Record<string, string> = {
    ...Object.fromEntries(
      rows.flatMap((row) =>
        row.result.candidates[0]
          ? [[row.identification.slot, row.result.candidates[0].component.id]]
          : [],
      ),
    ),
    ...overrides,
  };
  const setChosenIds = (update: (current: Record<string, string>) => Record<string, string>) =>
    setOverrides((current) => update({ ...chosenIds, ...current }));
  const [changingSlot, setChangingSlot] = useState<Slot | null>(null);
  const [closeUpSlot, setCloseUpSlot] = useState<Slot | null>(null);

  function confirm() {
    const parts: Bike["parts"] = {};
    for (const row of rows) {
      const slot = row.identification.slot;
      const chosenId = chosenIds[slot];
      if (chosenId && row.alternatives.some((part) => part.id === chosenId)) {
        parts[slot] = { componentId: chosenId };
      } else {
        const label = [row.identification.brand, row.identification.model]
          .filter(Boolean)
          .join(" ");
        parts[slot] = label ? { unknown: true, label } : { unknown: true };
      }
    }
    const bike: Bike = {
      id: "my-bike",
      name: "My bike",
      // Frame standards are not guessed from a photo; compatibility answers "unknown".
      constraints: {},
      parts,
    };
    const saved = saveGarage({
      version: 1,
      bike,
      photoDataUrl: pending?.photoDataUrl,
      savedAt: new Date().toISOString(),
    });
    if (!saved) {
      // Quota or private mode: retry without the photo before giving up.
      const savedWithoutPhoto = saveGarage({
        version: 1,
        bike,
        savedAt: new Date().toISOString(),
      });
      if (!savedWithoutPhoto) {
        setSaveError("This browser refused to save your bike (storage full or private mode).");
        return;
      }
      setSaveError("Bike saved without its photo: browser storage is full.");
    }
    clearPendingIdentification();
    router.push("/");
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col bg-ground">
      <header className="flex h-14 items-center gap-3 border-b border-line bg-surface px-4">
        <Link
          href="/add"
          aria-label="Back to photo step"
          className="flex h-11 w-11 items-center justify-center text-xl text-ink"
        >
          ‹
        </Link>
        <p className="font-semibold text-ink">Add my bike</p>
        <p className={`${EYEBROW} ml-auto`}>Step 2 / 3</p>
      </header>

      <main className="flex-1 px-4 pb-6 pt-4">
        <div className="overflow-hidden rounded-xl bg-surface-sunken">
          {pending?.photoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- local data URL from this device
            <img
              src={pending.photoDataUrl}
              alt="Your bike, drive side"
              className="aspect-[4/3] w-full object-cover"
            />
          ) : (
            <div className="flex h-44 items-center justify-center">
              <p className="text-sm text-ink-muted">Your bike photo · drive side</p>
            </div>
          )}
        </div>
        {demo ? (
          <p className="mt-3 rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink-body">
            <span className="font-semibold text-warning">Demo mode.</span> No vision model is
            connected yet, so these parts are simulated, not read from your photo. Matching and
            weights below are real catalog data.
          </p>
        ) : null}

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
                    Pick the right one below, or go back and add a close-up.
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
        {saveError ? (
          <p role="alert" className="mb-3 text-sm font-medium text-negative">
            {saveError}
          </p>
        ) : null}
        <button
          type="button"
          onClick={confirm}
          className="flex h-12 w-full items-center justify-center rounded-md bg-ink font-semibold text-surface"
        >
          Looks right — open my garage
        </button>
      </footer>
    </div>
  );
}
