"use client";

import { useState } from "react";
import type { BikeMatch } from "@/domain/bike-matching";
import type { BikeBuild } from "@/domain/schemas/bike-build";
import { useI18n } from "@/lib/i18n";

/** Best versions shown first; the full list stays one tap away. */
const MAX_SUGGESTIONS = 4;

/**
 * "Is this your bike?" (SPEC §6.1): the versions the photo allows, one tap to confirm. Confirming
 * fills the factory parts; the list below keeps what the photo shows was changed.
 */
export function BikePicker({
  builds,
  match,
  selected,
  onSelect,
}: {
  builds: readonly BikeBuild[];
  match: BikeMatch;
  selected: BikeBuild | undefined;
  onSelect: (id: string | null) => void;
}) {
  const { t } = useI18n();
  const [showAll, setShowAll] = useState(false);
  const recognised = match.status !== "none";

  if (!recognised && !showAll && !selected) {
    return (
      <button
        type="button"
        onClick={() => setShowAll(true)}
        className="mt-6 flex h-12 w-full items-center justify-center rounded-md border border-ink bg-surface px-4 font-semibold text-ink"
      >
        {t("bike.pick")}
      </button>
    );
  }

  const suggested = match.candidates.slice(0, MAX_SUGGESTIONS).map(({ build }) => build);
  const listed = showAll ? builds : suggested;
  const options =
    selected && !listed.some((build) => build.id === selected.id) ? [selected, ...listed] : listed;

  return (
    <fieldset className="mt-6 rounded-lg border border-line bg-surface p-4">
      <legend className="sr-only">{t("bike.title")}</legend>
      <p aria-hidden="true" className="font-semibold text-ink">
        {t(match.status === "match" ? "bike.title" : "bike.titleWhich")}
      </p>
      <p className="mt-1 text-sm text-ink-body">{t("bike.hint")}</p>
      <div className="mt-3 flex flex-col gap-2">
        {options.map((build) => (
          <label
            key={build.id}
            className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm ${
              selected?.id === build.id
                ? "border-2 border-signal bg-signal-tint text-ink"
                : "border border-line bg-surface text-ink-body"
            }`}
          >
            <input
              type="radio"
              name="bike-build"
              value={build.id}
              checked={selected?.id === build.id}
              onChange={() => onSelect(build.id)}
              className="h-4 w-4 shrink-0"
            />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-ink">
                {build.brand} {build.name}
              </span>
              <span className="block text-ink-muted">
                {build.groupset} · {build.colors.join(" / ")}
              </span>
            </span>
            <span className="font-mono text-[13px] text-ink">{build.year}</span>
          </label>
        ))}
        <label
          className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm text-ink-body ${
            selected ? "border border-line" : "border border-ink"
          }`}
        >
          <input
            type="radio"
            name="bike-build"
            value=""
            checked={!selected}
            onChange={() => onSelect(null)}
            className="h-4 w-4 shrink-0"
          />
          {t("bike.none")}
        </label>
      </div>
      {!showAll && suggested.length < builds.length ? (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="mt-1 flex h-11 items-center text-sm font-medium text-ink-muted"
        >
          {t("bike.showAll")}
        </button>
      ) : null}
    </fieldset>
  );
}
