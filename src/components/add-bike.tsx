"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { fitDetailCrops, identifyResponseSchema } from "@/domain/identify-api";
import { MAX_PHOTOS, type PhotoKind } from "@/domain/merge-identifications";
import { PhotoError, processBikePhoto, type ProcessedPhoto } from "@/lib/photo";
import { LanguageToggle, useI18n, type MessageKey } from "@/lib/i18n";
import { savePendingIdentification } from "@/lib/storage";

const EYEBROW = "font-mono text-xs uppercase tracking-[0.12em] text-ink-muted";

const CLOSE_UP_KINDS: Exclude<PhotoKind, "whole">[] = ["drivetrain", "wheels", "cockpit", "other"];
const KIND_LABEL_KEYS: Record<PhotoKind, MessageKey> = {
  whole: "photoKind.whole",
  wheels: "photoKind.wheels",
  drivetrain: "photoKind.drivetrain",
  cockpit: "photoKind.cockpit",
  other: "photoKind.other",
};

interface CloseUp {
  id: number;
  kind: Exclude<PhotoKind, "whole">;
  photo: ProcessedPhoto;
}

/**
 * Onboarding step 1/3 (SPEC §6.1): one required whole-bike drive-side photo plus optional
 * labelled close-ups. Everything is resized and EXIF-stripped in the browser; only the main
 * photo is kept for the garage, close-ups live for this session's identification only.
 */
export function AddBike() {
  const { t } = useI18n();
  const router = useRouter();
  const [photo, setPhoto] = useState<ProcessedPhoto | null>(null);
  const [closeUps, setCloseUps] = useState<CloseUp[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const nextId = useRef(1);
  const photoCount = (photo ? 1 : 0) + closeUps.length;

  function photoErrorMessage(cause: unknown): string {
    if (cause instanceof PhotoError && cause.code === "heic") return t("add.errorHeic");
    if (cause instanceof PhotoError && cause.code === "too-large") return t("add.errorTooLarge");
    if (cause instanceof PhotoError && cause.code === "prepare-failed")
      return t("add.errorPrepare");
    return t("add.errorPhoto");
  }

  async function onMainFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      setPhoto(await processBikePhoto(file, { detailCrops: true }));
    } catch (cause) {
      setPhoto(null);
      setError(photoErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function onCloseUpFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    setBusy(true);
    try {
      const room = MAX_PHOTOS - photoCount;
      const accepted = [...files].slice(0, Math.max(0, room));
      const processed: CloseUp[] = [];
      for (const file of accepted) {
        processed.push({
          id: nextId.current++,
          kind: "drivetrain",
          photo: await processBikePhoto(file),
        });
      }
      setCloseUps((current) => [...current, ...processed]);
    } catch (cause) {
      setError(photoErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function onContinue() {
    if (!photo) return;
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/identify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          photos: fitDetailCrops([
            {
              imageDataUrl: photo.identifyDataUrl,
              kind: "whole",
              ...(photo.detailDataUrls.length > 0 ? { detailDataUrls: photo.detailDataUrls } : {}),
            },
            ...closeUps.map((closeUp) => ({
              imageDataUrl: closeUp.photo.identifyDataUrl,
              kind: closeUp.kind,
            })),
          ]),
        }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setError(t("add.errorIdentify"));
        return;
      }
      const parsedResult = identifyResponseSchema.safeParse(payload);
      if (!parsedResult.success) {
        setError(t("add.errorUnreadable"));
        return;
      }
      const result = parsedResult.data;
      const pending = {
        version: 1 as const,
        demo: result.demo,
        identifications: result.identifications,
        rotorMount: result.rotorMount,
        markings: result.markings,
        groupsetBrand: result.groupsetBrand,
        photoCount,
      };
      // Only the main photo is kept; close-ups are never stored durably.
      const saved = savePendingIdentification({ ...pending, photoDataUrl: photo.storageDataUrl });
      if (!saved && !savePendingIdentification(pending)) {
        setError(t("add.errorStorage"));
        return;
      }
      router.push("/review");
    } catch {
      setError(t("add.errorUnreachable"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col bg-ground">
      <header className="flex h-14 items-center gap-3 border-b border-line bg-surface px-4">
        <Link
          href="/"
          aria-label={t("add.back")}
          className="flex h-11 w-11 items-center justify-center text-xl text-ink"
        >
          ‹
        </Link>
        <p className="font-semibold text-ink">{t("add.title")}</p>
        <LanguageToggle />
        <p className={EYEBROW}>{t("add.step")}</p>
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
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          {t("add.heading")}
        </h1>
        <p className="mt-2 text-ink-body">{t("add.intro")}</p>
        <ul className="mt-3 flex flex-col gap-1 text-sm text-ink-body">
          <li>{t("add.tipChain")}</li>
          <li>{t("add.tipLight")}</li>
        </ul>

        <p className={`${EYEBROW} mt-6`}>{t("add.mainPhoto")}</p>
        <div className="mt-2 overflow-hidden rounded-xl bg-surface-sunken">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- local data URL preview
            <img
              src={photo.storageDataUrl}
              alt={t("stage.photoAlt")}
              className="aspect-[4/3] w-full object-cover"
            />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center px-6 text-center">
              <p className="text-sm text-ink-muted">{t("add.photoPlaceholder")}</p>
            </div>
          )}
        </div>

        <label
          htmlFor="bike-photo"
          className="mt-4 flex h-12 cursor-pointer items-center justify-center rounded-md border border-ink px-4 font-semibold text-ink"
        >
          {photo ? t("add.chooseAnother") : t("add.choose")}
        </label>
        <input
          id="bike-photo"
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => void onMainFile(event.target.files?.[0])}
        />

        <h2 className="mt-8 font-display text-xl font-bold tracking-tight text-ink">
          {t("add.closeUpsTitle")}
        </h2>
        <p className="mt-1 text-sm text-ink-body">{t("add.closeUpsBody", { max: MAX_PHOTOS })}</p>

        {closeUps.length > 0 ? (
          <ul className="mt-4 flex flex-col gap-3">
            {closeUps.map((closeUp) => (
              <li
                key={closeUp.id}
                className="flex items-center gap-3 rounded-lg border border-line bg-surface p-3"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- local data URL preview */}
                <img
                  src={closeUp.photo.storageDataUrl}
                  alt={t(KIND_LABEL_KEYS[closeUp.kind])}
                  className="h-16 w-20 shrink-0 rounded-md object-cover"
                />
                <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm text-ink-muted">
                  {t("add.photoKind")}
                  <select
                    value={closeUp.kind}
                    onChange={(event) =>
                      setCloseUps((current) =>
                        current.map((item) =>
                          item.id === closeUp.id
                            ? { ...item, kind: event.target.value as CloseUp["kind"] }
                            : item,
                        ),
                      )
                    }
                    className="h-11 rounded-md border border-line bg-surface px-2 text-ink"
                  >
                    {CLOSE_UP_KINDS.map((kind) => (
                      <option key={kind} value={kind}>
                        {t(KIND_LABEL_KEYS[kind])}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  aria-label={t("add.removePhoto")}
                  onClick={() =>
                    setCloseUps((current) => current.filter((item) => item.id !== closeUp.id))
                  }
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-lg text-ink-muted"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <label
          htmlFor="close-up-photos"
          aria-disabled={photoCount >= MAX_PHOTOS}
          className={`mt-4 flex h-12 items-center justify-center rounded-md border border-line bg-surface px-4 font-semibold text-ink ${
            photoCount >= MAX_PHOTOS ? "opacity-40" : "cursor-pointer"
          }`}
        >
          {t("add.addCloseUps")}
        </label>
        <input
          id="close-up-photos"
          type="file"
          accept="image/*"
          multiple
          disabled={photoCount >= MAX_PHOTOS}
          className="sr-only"
          onChange={(event) => void onCloseUpFiles(event.target.files)}
        />
        <p className="mt-2 font-mono text-xs text-ink-muted">
          {t("add.photosCount", { count: photoCount, max: MAX_PHOTOS })}
        </p>

        <ul className="mt-5 flex flex-col gap-2 text-sm text-ink-body">
          <li>{t("add.noteResize")}</li>
          <li>{t("add.notePrivacy")}</li>
          <li>{t("add.noteHeic")}</li>
        </ul>

        {error ? (
          <p role="alert" className="mt-4 text-sm font-medium text-negative">
            {error}
          </p>
        ) : null}
      </main>

      <footer className="sticky bottom-0 border-t border-line bg-ground px-4 py-4">
        <button
          type="button"
          disabled={!photo || busy}
          onClick={() => void onContinue()}
          className="flex h-12 w-full items-center justify-center rounded-md bg-ink font-semibold text-surface disabled:opacity-40"
        >
          {busy ? t("add.reading") : t("add.identify")}
        </button>
      </footer>
    </div>
  );
}
