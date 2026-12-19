"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { identifyResponseSchema } from "@/domain/identify-api";
import { PhotoError, processBikePhoto, type ProcessedPhoto } from "@/lib/photo";
import { savePendingIdentification } from "@/lib/storage";

const EYEBROW = "font-mono text-xs uppercase tracking-[0.12em] text-ink-muted";

/**
 * Onboarding step 1/3 (SPEC §6.1): pick a drive-side photo, preview it, send the resized,
 * EXIF-stripped copy to /api/identify, then hand the result to the review step. The photo is
 * processed in the browser; the garage copy stays on this device.
 */
export function AddBike() {
  const router = useRouter();
  const [photo, setPhoto] = useState<ProcessedPhoto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      setPhoto(await processBikePhoto(file));
    } catch (cause) {
      setPhoto(null);
      setError(
        cause instanceof PhotoError && cause.message.length > 20
          ? cause.message
          : "That photo could not be read. Try a JPEG or PNG of the whole bike, drive side.",
      );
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
        body: JSON.stringify({ imageDataUrl: photo.identifyDataUrl }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          payload && typeof payload === "object" && "error" in payload
            ? String((payload as { error: unknown }).error)
            : "Identification failed. Your photo was not stored.";
        setError(message);
        return;
      }
      const parsedResult = identifyResponseSchema.safeParse(payload);
      if (!parsedResult.success) {
        setError("Identification returned an unreadable answer. Your photo was not stored.");
        return;
      }
      const result = parsedResult.data;
      const saved = savePendingIdentification({
        version: 1,
        demo: result.demo,
        identifications: result.identifications,
        photoDataUrl: photo.storageDataUrl,
      });
      if (!saved) {
        // Session storage quota: keep the identifications, drop the photo copy, still proceed.
        const savedWithoutPhoto = savePendingIdentification({
          version: 1,
          demo: result.demo,
          identifications: result.identifications,
        });
        if (!savedWithoutPhoto) {
          setError("This browser refused to keep the result for the next step. Try again.");
          return;
        }
      }
      router.push("/review");
    } catch {
      setError("Identification is unreachable right now. Your photo was not stored.");
    } finally {
      setBusy(false);
    }
  }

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
        <p className={`${EYEBROW} ml-auto`}>Step 1 / 3</p>
      </header>

      <main className="flex-1 px-4 pb-6 pt-4">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          One photo, drive side
        </h1>
        <p className="mt-2 text-ink-body">
          Whole bike in frame, chain side facing the camera, plain background if you can. Markings
          on the derailleur, crank and rims are what get read.
        </p>

        <div className="mt-6 overflow-hidden rounded-xl bg-surface-sunken">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- local data URL preview
            <img
              src={photo.storageDataUrl}
              alt="Your bike, drive side"
              className="aspect-[4/3] w-full object-cover"
            />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center px-6 text-center">
              <p className="text-sm text-ink-muted">Your bike photo · drive side</p>
            </div>
          )}
        </div>

        <label
          htmlFor="bike-photo"
          className="mt-4 flex h-12 cursor-pointer items-center justify-center rounded-md border border-ink px-4 font-semibold text-ink"
        >
          {photo ? "Choose another photo" : "Choose a photo"}
        </label>
        <input
          id="bike-photo"
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => void onFile(event.target.files?.[0])}
        />

        <ul className="mt-5 flex flex-col gap-2 text-sm text-ink-body">
          <li>Resized and stripped of location data in your browser before anything is sent.</li>
          <li>The photo is never stored on a server; the garage copy stays on this device.</li>
          <li>HEIC works only if your browser can decode it; JPEG always works.</li>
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
          {busy ? "Reading your bike…" : "Identify my parts"}
        </button>
      </footer>
    </div>
  );
}
