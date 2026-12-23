"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import type { RotorMount } from "@/domain/schemas";

import { searchCatalog } from "@/domain/catalog-search";
import { DEMO_IDENTIFICATIONS } from "@/domain/demo-identifications";
import type { PendingIdentification } from "@/domain/garage-storage";
import { identifyResponseSchema } from "@/domain/identify-api";
import type { PartPosition } from "@/domain/identification";
import { resolveMarkerPosition } from "@/domain/marker-positions";
import { formatGrams } from "@/domain/format";
import { matchIdentification, type MatchResult } from "@/domain/matching";
import {
  closeUpRequests,
  MAX_PHOTOS,
  mergeCloseUpRound,
  type CloseUpRequest,
  type MergedIdentification,
} from "@/domain/merge-identifications";
import { factoryPartApplies, factoryPartName, matchBike } from "@/domain/bike-matching";
import { SLOTS, type Bike, type Catalog, type Component, type Slot } from "@/domain/schemas";
import type { BikeBuild } from "@/domain/schemas/bike-build";
import { BikePicker } from "./bike-picker";
import { clearPendingIdentification, loadPendingIdentification, saveGarage } from "@/lib/storage";
import { SLOT_LABEL_KEYS } from "./slot-labels";
import { PhotoError, processBikePhoto } from "@/lib/photo";
import { LanguageToggle, useI18n, type MessageKey } from "@/lib/i18n";
import { BikeStage, type StageMarker } from "./bike-stage";

const EYEBROW = "font-mono text-xs uppercase tracking-[0.12em] text-ink-muted";

interface ReviewRow {
  identification: MergedIdentification;
  result: MatchResult;
  alternatives: Component[];
  /** Set when the confirmed bike's factory part stands for this slot (not seen on the photo). */
  factory?: { name: string; componentId?: string };
}

interface ManualEntry {
  brand: string;
  model: string;
}

function badgeFor(
  row: ReviewRow,
  chosen: Component | undefined,
  manual: ManualEntry | undefined,
  t: (key: MessageKey) => string,
): { label: string; className: string } {
  if (manual) return { label: t("review.manualBadge"), className: "text-ink-muted" };
  if (!chosen || row.result.status !== "match") {
    return { label: t("review.notSure"), className: "text-warning" };
  }
  return row.identification.confidence === "high"
    ? { label: t("review.sure"), className: "text-positive" }
    : { label: t("review.likely"), className: "text-warning" };
}

export function Review({ catalog, builds }: { catalog: Catalog; builds: readonly BikeBuild[] }) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [saveError, setSaveError] = useState<string | null>(null);
  const pending = useSyncExternalStore<PendingIdentification | null>(
    () => () => {},
    loadPendingIdentification,
    () => null,
  );
  const demo = pending ? pending.demo : true;

  // Identifications start from the upload step, then close-up rounds merge into this state.
  const [identificationState, setIdentificationState] = useState<{
    source: PendingIdentification | null;
    items: MergedIdentification[];
  } | null>(null);
  const identifications: MergedIdentification[] =
    identificationState && identificationState.source === pending
      ? identificationState.items
      : (pending?.identifications ?? DEMO_IDENTIFICATIONS);
  const setIdentifications = (items: MergedIdentification[]) =>
    setIdentificationState({ source: pending, items });

  const [photoCount, setPhotoCount] = useState<number | null>(null);
  const photosSpent = photoCount ?? pending?.photoCount ?? 1;
  const [dismissed, setDismissed] = useState<Set<Slot>>(new Set());
  const [closeUpBusy, setCloseUpBusy] = useState<Slot | null>(null);
  const [closeUpMessage, setCloseUpMessage] = useState<string | null>(null);

  // The complete bike: recognised from the frame text and the parts read, confirmed by the rider.
  const bikeMatch = useMemo(
    () =>
      matchBike(
        {
          markings: pending?.markings ?? [],
          identifications,
          groupsetBrand: pending?.groupsetBrand,
        },
        builds,
        catalog,
      ),
    [builds, catalog, identifications, pending],
  );
  const [bikeChoice, setBikeChoice] = useState<string | null | undefined>(undefined);
  const suggestedId =
    bikeMatch.status === "match" ? (bikeMatch.candidates[0]?.build.id ?? null) : null;
  const selectedBuild = builds.find(
    (build) => build.id === (bikeChoice === undefined ? suggestedId : bikeChoice),
  );

  const rows = useMemo<ReviewRow[]>(() => {
    const seen = new Set(identifications.map((item) => item.slot));
    // Factory parts the photo did not show get a row too, so the rider can check them.
    const unseen = SLOTS.filter((slot) => selectedBuild?.parts[slot] && !seen.has(slot)).map(
      (slot): MergedIdentification => ({
        slot,
        brand: null,
        model: null,
        modelCode: null,
        speeds: null,
        confidence: "low",
        evidence: "",
      }),
    );
    return [...identifications, ...unseen].map((identification) => {
      const result = matchIdentification(identification, catalog);
      const part = selectedBuild?.parts[identification.slot];
      const name = part && factoryPartName(part, catalog);
      return {
        identification,
        result,
        alternatives: matchIdentification(identification, catalog, {
          minScore: 0,
          limit: 50,
        }).candidates.map((candidate) => candidate.component),
        ...(part && name && factoryPartApplies(identification, part, catalog, result)
          ? {
              factory: {
                name: `${name.brand} ${name.model}`,
                ...("componentId" in part ? { componentId: part.componentId } : {}),
              },
            }
          : {}),
      };
    });
  }, [catalog, identifications, selectedBuild]);

  const factorySlots = new Set(
    rows.filter((row) => row.factory).map((row) => row.identification.slot),
  );
  const requests = closeUpRequests(
    rows.map((row) => ({
      slot: row.identification.slot,
      confidence: row.identification.confidence,
      matchStatus: row.result.status,
    })),
  ).filter((request) => !dismissed.has(request.slot) && !factorySlots.has(request.slot));

  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [manualEntries, setManualEntries] = useState<Partial<Record<Slot, ManualEntry>>>({});
  const chosenIds: Record<string, string> = {
    ...Object.fromEntries(
      rows.flatMap((row) => {
        const id = row.factory ? row.factory.componentId : row.result.candidates[0]?.component.id;
        return id ? [[row.identification.slot, id]] : [];
      }),
    ),
    ...overrides,
  };
  // Disc rotors (no slot of their own): prefilled from the photo, always correctable or skippable.
  const [rotorChoice, setRotorChoice] = useState<RotorMount | "unknown" | null>(null);
  const detectedRotor = pending?.rotorMount;
  // The confirmed bike's factory rotors beat a doubtful reading, not a sure one.
  const rotorFromPhoto =
    !selectedBuild?.rotorMount || detectedRotor?.confidence === "high"
      ? detectedRotor?.mount
      : undefined;
  const rotorValue: RotorMount | "unknown" =
    rotorChoice ?? rotorFromPhoto ?? selectedBuild?.rotorMount ?? "unknown";
  const [changingSlot, setChangingSlot] = useState<Slot | null>(null);
  const [manualSlot, setManualSlot] = useState<Slot | null>(null);
  const [activeSlot, setActiveSlot] = useState<Slot | null>(null);
  const [markerOverrides, setMarkerOverrides] = useState<Partial<Record<Slot, PartPosition>>>({});
  const markers: StageMarker[] = rows.map((row, i) => ({
    slot: row.identification.slot,
    index: i + 1,
    label: t(SLOT_LABEL_KEYS[row.identification.slot]),
    position: resolveMarkerPosition(
      row.identification.slot,
      row.identification.position,
      markerOverrides[row.identification.slot],
    ),
  }));

  const presentSlots = new Set<Slot>([
    ...rows.map((row) => row.identification.slot),
    ...(Object.keys(manualEntries) as Slot[]),
    ...(Object.keys(overrides) as Slot[]),
  ]);
  const absentSlots = SLOTS.filter((slot) => !presentSlots.has(slot));

  async function onCloseUpFile(request: CloseUpRequest, file: File | undefined) {
    if (!file || closeUpBusy) return;
    if (photosSpent >= MAX_PHOTOS) {
      setCloseUpMessage(t("review.closeUpLimit", { max: MAX_PHOTOS }));
      return;
    }
    setCloseUpBusy(request.slot);
    setCloseUpMessage(null);
    try {
      const photo = await processBikePhoto(file);
      const response = await fetch("/api/identify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          photos: [
            { imageDataUrl: photo.identifyDataUrl, kind: request.kind, targetSlot: request.slot },
          ],
        }),
      });
      const payload: unknown = await response.json().catch(() => null);
      const parsed = response.ok ? identifyResponseSchema.safeParse(payload) : null;
      if (!parsed?.success) throw new Error("identify-failed");
      setIdentifications(
        mergeCloseUpRound(identifications, {
          kind: request.kind,
          photoIndex: photosSpent,
          identifications: parsed.data.identifications,
        }),
      );
      setPhotoCount(photosSpent + 1);
      // A fresh reading supersedes a manual/catalog override for that slot.
      setOverrides((current) => {
        const next = { ...current };
        delete next[request.slot];
        return next;
      });
      setCloseUpMessage(
        t("review.closeUpDone", { part: t(SLOT_LABEL_KEYS[request.slot]).toLowerCase() }),
      );
    } catch (cause) {
      setCloseUpMessage(
        cause instanceof PhotoError ? t("add.errorPhoto") : t("review.closeUpFailed"),
      );
    } finally {
      setCloseUpBusy(null);
    }
  }

  function confirm() {
    const parts: Bike["parts"] = {};
    for (const row of rows) {
      const slot = row.identification.slot;
      const manual = manualEntries[slot];
      const chosenId = chosenIds[slot];
      if (manual) {
        parts[slot] = { manual: true, brand: manual.brand, model: manual.model };
      } else if (chosenId && catalog.some((part) => part.id === chosenId && part.slot === slot)) {
        const fromFactory = row.factory !== undefined && overrides[slot] === undefined;
        parts[slot] = { componentId: chosenId, ...(fromFactory ? { factory: true } : {}) };
      } else if (row.factory) {
        parts[slot] = { unknown: true, label: row.factory.name, factory: true };
      } else {
        const label = [row.identification.brand, row.identification.model]
          .filter(Boolean)
          .join(" ");
        parts[slot] = label ? { unknown: true, label } : { unknown: true };
      }
    }
    // Parts added by hand for slots the model never saw.
    for (const [slot, manual] of Object.entries(manualEntries) as [Slot, ManualEntry][]) {
      if (!parts[slot]) parts[slot] = { manual: true, brand: manual.brand, model: manual.model };
    }
    for (const [slot, componentId] of Object.entries(overrides) as [Slot, string][]) {
      if (!parts[slot] && catalog.some((part) => part.id === componentId && part.slot === slot)) {
        parts[slot] = { componentId };
      }
    }
    const bike: Bike = {
      id: "my-bike",
      name: selectedBuild ? `${selectedBuild.brand} ${selectedBuild.name}` : "My bike",
      constraints: selectedBuild?.constraints ?? {},
      ...(rotorValue === "unknown" ? {} : { rotorMount: rotorValue }),
      parts,
    };
    const markerPositions = Object.fromEntries(
      markers.map((marker) => [marker.slot, marker.position]),
    );
    const saved = saveGarage({
      version: 1,
      bike,
      photoDataUrl: pending?.photoDataUrl,
      markerPositions,
      savedAt: new Date().toISOString(),
    });
    if (!saved) {
      const savedWithoutPhoto = saveGarage({
        version: 1,
        bike,
        markerPositions,
        savedAt: new Date().toISOString(),
      });
      if (!savedWithoutPhoto) {
        setSaveError(t("review.saveError"));
        return;
      }
      setSaveError(t("review.savedWithoutPhoto"));
    }
    clearPendingIdentification();
    router.push("/");
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col bg-ground">
      <header className="flex h-14 items-center gap-3 border-b border-line bg-surface px-4">
        <Link
          href="/add"
          aria-label={t("review.back")}
          className="flex h-11 w-11 items-center justify-center text-xl text-ink"
        >
          ‹
        </Link>
        <p className="font-semibold text-ink">{t("review.title")}</p>
        <LanguageToggle />
        <p className={EYEBROW}>{t("review.step")}</p>
        <nav aria-label={t("nav.main")} className="ml-auto flex items-center gap-4 text-sm">
          <Link href="/" className="text-ink-muted">
            {t("nav.garage")}
          </Link>
          <Link href="/catalog" className="hidden text-ink-muted sm:inline">
            {t("nav.catalog")}
          </Link>
          <Link href="/compare" className="hidden text-ink-muted sm:inline">
            {t("nav.compare")}
          </Link>
        </nav>
      </header>

      <main className="flex-1 px-4 pb-6 pt-4">
        <BikeStage
          markers={markers}
          activeSlot={activeSlot}
          onSelect={setActiveSlot}
          photoDataUrl={pending?.photoDataUrl}
          onMarkerMove={(slot, position) =>
            setMarkerOverrides((current) => ({ ...current, [slot]: position }))
          }
        />
        <div className="mt-2 flex items-center gap-3">
          <p className="text-sm text-ink-muted">{t("garage.dragHint")}</p>
          {Object.keys(markerOverrides).length > 0 ? (
            <button
              type="button"
              onClick={() => setMarkerOverrides({})}
              className="flex h-11 items-center rounded-md px-2 text-sm font-medium text-ink-muted"
            >
              {t("garage.resetMarkers")}
            </button>
          ) : null}
        </div>
        {demo ? (
          <p className="mt-3 rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink-body">
            <span className="font-semibold text-warning">{t("review.demoTitle")}</span>{" "}
            {t("review.demoBody")}
          </p>
        ) : null}

        <BikePicker
          builds={builds}
          match={bikeMatch}
          selected={selectedBuild}
          onSelect={(id) => {
            setBikeChoice(id);
            setRotorChoice(null);
          }}
        />

        <h1 className="mt-6 font-display text-3xl font-bold tracking-tight text-ink">
          {t(selectedBuild ? "review.toCheck" : "review.found", { count: rows.length })}
        </h1>
        <p className="mt-2 text-ink-body">{t("review.intro")}</p>

        {closeUpMessage ? (
          <p role="status" className="mt-4 text-sm font-medium text-ink-body">
            {closeUpMessage}
          </p>
        ) : null}

        {/* Targeted close-up requests: helpful, never blocking. */}
        {requests.length > 0 ? (
          <section aria-label={t("review.closeUpTitle")} className="mt-6 flex flex-col gap-3">
            {requests.map((request) => (
              <div key={request.slot} className="rounded-lg border border-line bg-surface p-4">
                <p className={EYEBROW}>
                  {t("review.closeUpTitle")} · {t(SLOT_LABEL_KEYS[request.slot])}
                </p>
                <p className="mt-1 text-sm text-ink-body">
                  {t(request.reason === "missing" ? "review.closeUpMissing" : "review.closeUpAsk", {
                    part: t(SLOT_LABEL_KEYS[request.slot]).toLowerCase(),
                  })}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <label
                    htmlFor={`close-up-${request.slot}`}
                    className="flex h-11 cursor-pointer items-center rounded-md bg-ink px-4 text-sm font-semibold text-surface"
                  >
                    {closeUpBusy === request.slot
                      ? t("review.closeUpReading")
                      : t("review.closeUpUpload")}
                  </label>
                  <input
                    id={`close-up-${request.slot}`}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={closeUpBusy !== null}
                    onChange={(event) => void onCloseUpFile(request, event.target.files?.[0])}
                  />
                  <button
                    type="button"
                    onClick={() => setManualSlot(manualSlot === request.slot ? null : request.slot)}
                    className="flex h-11 items-center rounded-md border border-line bg-surface px-4 text-sm font-medium text-ink"
                  >
                    {t("review.manual")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDismissed((current) => new Set(current).add(request.slot))}
                    className="flex h-11 items-center rounded-md px-3 text-sm font-medium text-ink-muted"
                  >
                    {t("review.closeUpSkip")}
                  </button>
                </div>
                {manualSlot === request.slot ? (
                  <ManualEntryPanel
                    catalog={catalog}
                    slot={request.slot}
                    onCatalogPick={(component) => {
                      setOverrides((current) => ({ ...current, [request.slot]: component.id }));
                      setManualEntries((current) => {
                        const next = { ...current };
                        delete next[request.slot];
                        return next;
                      });
                      setDismissed((current) => new Set(current).add(request.slot));
                      setManualSlot(null);
                    }}
                    onManualSave={(entry) => {
                      setManualEntries((current) => ({ ...current, [request.slot]: entry }));
                      setDismissed((current) => new Set(current).add(request.slot));
                      setManualSlot(null);
                    }}
                  />
                ) : null}
              </div>
            ))}
          </section>
        ) : null}

        <ul className="mt-6">
          {rows.map((row, rowIndex) => {
            const slot = row.identification.slot;
            const manual = manualEntries[slot];
            const chosen = manual
              ? undefined
              : catalog.find((part) => part.id === chosenIds[slot] && part.slot === slot);
            const badge = badgeFor(row, chosen, manual, t);
            const factory =
              row.factory && !manual && overrides[slot] === undefined ? row.factory : undefined;
            const ambiguous = row.result.status === "ambiguous" && !manual && !row.factory;
            const [first, second] = row.result.candidates;
            const question = ambiguous
              ? first && second
                ? t("review.ambiguous", {
                    first: first.component.model,
                    second: second.component.model,
                  })
                : t("review.ambiguousPlain")
              : null;
            const read = row.identification.modelCode ?? row.identification.model;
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
                      {rowIndex + 1} · {t(SLOT_LABEL_KEYS[slot])}
                      {read ? ` · ${t("review.read", { text: read })}` : ""}
                      {row.identification.sourceKind && row.identification.sourceKind !== "whole"
                        ? ` · ${t("review.fromCloseUp")}`
                        : ""}
                    </p>
                    <p className="mt-1 font-semibold text-ink">
                      {manual
                        ? `${manual.brand} ${manual.model}`
                        : chosen
                          ? `${chosen.brand} ${chosen.model}`
                          : (factory?.name ?? t("review.noMatch"))}
                    </p>
                    {manual ? (
                      <p className="mt-1 text-sm text-ink-muted">
                        <span className="font-medium">{badge.label}</span> ·{" "}
                        {t("review.manualWeightUnknown")} · <span className="font-mono">— g</span>
                      </p>
                    ) : factory ? (
                      <p className="mt-1 text-sm font-medium text-ink-muted">
                        {t("review.factoryBadge")}
                        {factory.componentId ? null : (
                          <>
                            {" "}
                            · {t("review.manualWeightUnknown")} ·{" "}
                            <span className="font-mono">— g</span>
                          </>
                        )}
                      </p>
                    ) : question ? (
                      <p className="mt-1 text-sm text-warning">
                        <span aria-hidden="true">⚠ </span>
                        {question}
                      </p>
                    ) : (
                      <p className={`mt-1 text-sm font-medium ${badge.className}`}>{badge.label}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        // Nothing was read: search the catalog instead of listing random parts.
                        if (row.alternatives.length === 0) {
                          setManualSlot(manualSlot === slot ? null : slot);
                        } else {
                          setChangingSlot(changingSlot === slot ? null : slot);
                        }
                      }}
                      aria-expanded={
                        row.alternatives.length === 0 ? manualSlot === slot : changingSlot === slot
                      }
                      className="flex h-11 items-center rounded-md border border-line bg-surface px-4 text-sm font-medium text-ink"
                    >
                      {t("review.change")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setManualSlot(manualSlot === slot ? null : slot)}
                      aria-expanded={manualSlot === slot}
                      className="flex h-11 items-center rounded-md px-4 text-sm font-medium text-ink-muted"
                    >
                      {t("review.manual")}
                    </button>
                  </div>
                </div>

                {manualSlot === slot ? (
                  <ManualEntryPanel
                    catalog={catalog}
                    slot={slot}
                    onCatalogPick={(component) => {
                      setOverrides((current) => ({ ...current, [slot]: component.id }));
                      setManualEntries((current) => {
                        const next = { ...current };
                        delete next[slot];
                        return next;
                      });
                      setManualSlot(null);
                    }}
                    onManualSave={(entry) => {
                      setManualEntries((current) => ({ ...current, [slot]: entry }));
                      setManualSlot(null);
                    }}
                  />
                ) : null}

                {changingSlot === slot ? (
                  <fieldset className="mt-3">
                    <legend className="sr-only">
                      {t("review.choose", { part: t(SLOT_LABEL_KEYS[slot]).toLowerCase() })}
                    </legend>
                    <div className="flex flex-col gap-2">
                      {(ambiguous
                        ? row.result.candidates.map((c) => c.component)
                        : row.alternatives.slice(0, 6)
                      ).map((part) => (
                        <label
                          key={part.id}
                          className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm ${
                            !manual && chosenIds[slot] === part.id
                              ? "border-2 border-signal bg-signal-tint text-ink"
                              : "border-line bg-surface text-ink-body"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`part-${slot}`}
                            value={part.id}
                            checked={!manual && chosenIds[slot] === part.id}
                            onChange={() => {
                              setOverrides((current) => ({ ...current, [slot]: part.id }));
                              setManualEntries((current) => {
                                const next = { ...current };
                                delete next[slot];
                                return next;
                              });
                            }}
                            className="h-4 w-4 shrink-0"
                          />
                          <span className="flex-1">
                            {part.brand} {part.model}
                          </span>
                          <span className="font-mono text-[13px]">
                            {formatGrams(part.weightGrams, locale)}
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ) : null}
              </li>
            );
          })}
        </ul>

        {/* Manual-only parts for slots the model never saw. */}
        {absentSlots.length > 0 ? (
          <section className="mt-6">
            <h2 className="font-display text-xl font-bold tracking-tight text-ink">
              {t("review.addPart")}
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {absentSlots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setManualSlot(manualSlot === slot ? null : slot)}
                  aria-expanded={manualSlot === slot}
                  className="flex h-11 items-center rounded-pill border border-line bg-surface px-3 text-sm font-medium text-ink"
                >
                  {t(SLOT_LABEL_KEYS[slot])}
                </button>
              ))}
            </div>
            {manualSlot && absentSlots.includes(manualSlot) ? (
              <ManualEntryPanel
                catalog={catalog}
                slot={manualSlot}
                onCatalogPick={(component) => {
                  setOverrides((current) => ({ ...current, [manualSlot]: component.id }));
                  setManualSlot(null);
                }}
                onManualSave={(entry) => {
                  setManualEntries((current) => ({ ...current, [manualSlot]: entry }));
                  setManualSlot(null);
                }}
              />
            ) : null}
          </section>
        ) : null}

        {/* Parts added by hand for absent slots, shown honestly. */}
        {(Object.entries(manualEntries) as [Slot, ManualEntry][])
          .filter(([slot]) => !rows.some((row) => row.identification.slot === slot))
          .map(([slot, entry]) => (
            <p key={slot} className="mt-3 text-sm text-ink-body">
              <span className={EYEBROW}>{t(SLOT_LABEL_KEYS[slot])}</span>{" "}
              <span className="font-semibold text-ink">
                {entry.brand} {entry.model}
              </span>{" "}
              · {t("review.manualBadge")} · <span className="font-mono">— g</span>
            </p>
          ))}

        <fieldset className="mt-8 border-t border-line pt-5">
          <legend className={EYEBROW}>{t("review.rotorsTitle")}</legend>
          <p className="mt-2 text-sm leading-relaxed text-ink-body">{t("review.rotorsHint")}</p>
          {detectedRotor?.mount ? (
            <p className="mt-1 text-sm text-ink-muted">
              {t("review.rotorsDetected", {
                confidence:
                  detectedRotor.confidence === "high" ? t("review.sure") : t("review.likely"),
              })}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {(
              [
                ["centerlock", "review.rotorsCenterlock"],
                ["6-bolt", "review.rotors6Bolt"],
                ["unknown", "review.rotorsUnknown"],
              ] as const
            ).map(([value, key]) => (
              <label
                key={value}
                className={`flex h-11 cursor-pointer items-center gap-2 rounded-pill border px-4 text-sm ${
                  rotorValue === value
                    ? "border-ink bg-ink font-medium text-surface"
                    : "border-line bg-surface text-ink"
                }`}
              >
                <input
                  type="radio"
                  name="rotor-mount"
                  value={value}
                  checked={rotorValue === value}
                  onChange={() => setRotorChoice(value)}
                  className="sr-only"
                />
                {t(key)}
              </label>
            ))}
          </div>
        </fieldset>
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
          {t("review.confirm")}
        </button>
      </footer>
    </div>
  );
}

/** Catalog search + free-text fallback: manual entry is always available, never blocking. */
function ManualEntryPanel({
  catalog,
  slot,
  onCatalogPick,
  onManualSave,
}: {
  catalog: Catalog;
  slot: Slot;
  onCatalogPick: (component: Component) => void;
  onManualSave: (entry: ManualEntry) => void;
}) {
  const { locale, t } = useI18n();
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const results = useMemo(() => searchCatalog(catalog, slot, query), [catalog, slot, query]);
  const canSave = brand.trim().length > 0 && model.trim().length > 0;

  return (
    <div className="mt-3 rounded-lg border border-line bg-surface p-4">
      <p className={EYEBROW}>
        {t("review.manualTitle", { part: t(SLOT_LABEL_KEYS[slot]).toLowerCase() })}
      </p>
      <label className="mt-3 flex flex-col gap-1 text-sm text-ink-muted">
        {t("review.manualSearch")}
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("review.manualSearchPlaceholder")}
          className="h-11 rounded-md border border-line bg-surface px-3 text-ink"
        />
      </label>
      {results.length > 0 ? (
        <ul className="mt-2 flex flex-col">
          {results.map((component) => (
            <li key={component.id} className="border-b border-line last:border-b-0">
              <button
                type="button"
                onClick={() => onCatalogPick(component)}
                className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left text-sm"
              >
                <span className="text-ink">
                  <span className="text-ink-muted">{component.brand} </span>
                  {component.model}
                </span>
                <span className="shrink-0 font-mono text-[13px] text-ink">
                  {formatGrams(component.weightGrams, locale)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-ink-muted">{t("review.manualNoResults")}</p>
      )}

      <p className="mt-4 text-sm text-ink-body">{t("review.manualFreeText")}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-sm text-ink-muted">
          {t("review.manualBrand")}
          <input
            type="text"
            value={brand}
            onChange={(event) => setBrand(event.target.value)}
            className="h-11 rounded-md border border-line bg-surface px-3 text-ink"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-ink-muted">
          {t("review.manualModel")}
          <input
            type="text"
            value={model}
            onChange={(event) => setModel(event.target.value)}
            className="h-11 rounded-md border border-line bg-surface px-3 text-ink"
          />
        </label>
      </div>
      <button
        type="button"
        disabled={!canSave}
        onClick={() => onManualSave({ brand: brand.trim(), model: model.trim() })}
        className="mt-3 flex h-11 w-full items-center justify-center rounded-md bg-ink px-4 text-sm font-semibold text-surface disabled:opacity-40"
      >
        {t("review.manualSave")}
      </button>
    </div>
  );
}
