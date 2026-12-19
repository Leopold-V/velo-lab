"use client";

import { useState } from "react";

import type { PartPosition } from "@/domain/identification";
import type { Slot } from "@/domain/schemas";
import { useI18n } from "@/lib/i18n";
import { PartMarker } from "./part-marker";

export interface StageMarker {
  slot: Slot;
  index: number;
  label: string;
  /** Centre on the photo/drawing, as fractions (0..1). */
  position: PartPosition;
}

interface BikeStageProps {
  markers: StageMarker[];
  activeSlot: Slot | null;
  onSelect: (slot: Slot) => void;
  /** Rider's own photo (local data URL). When present it replaces the drawing. */
  photoDataUrl?: string;
  /** Drag correction for a marker; omit to make markers tap-only. */
  onMarkerMove?: (slot: Slot, position: PartPosition) => void;
  onMarkerMoveEnd?: (slot: Slot, position: PartPosition) => void;
}

/**
 * Bike stage aligned on visual direction A ("Minimal workshop"): thick black frame, double
 * wheel circles turning signal orange while a wheel slot is active, numbered white markers.
 * Stands in for the rider's photo until photo onboarding lands (SPEC §6.2).
 */
export function BikeStage({
  markers,
  activeSlot,
  onSelect,
  photoDataUrl,
  onMarkerMove,
  onMarkerMoveEnd,
}: BikeStageProps) {
  const { t } = useI18n();
  const wheelsActive = activeSlot === "wheelset" || activeSlot === "tires";
  const wheelStroke = wheelsActive ? "stroke-signal" : "stroke-ink";
  // The inner stage keeps the photo's real aspect ratio (read on load) instead of cropping
  // with object-cover, so fractional marker positions always point at the same part.
  const [photoRatio, setPhotoRatio] = useState<number | null>(null);
  const ratio = photoDataUrl && photoRatio ? photoRatio : 800 / 520;
  return (
    <section
      aria-label={t("stage.bike")}
      className="relative aspect-[800/520] overflow-hidden rounded-xl bg-surface-sunken [container-type:size] lg:aspect-auto lg:h-full"
    >
      <div
        className="relative mx-auto"
        style={{
          aspectRatio: String(ratio),
          width: `min(100cqw, calc(100cqh * ${ratio}))`,
          maxHeight: "100%",
          // Safety cap: if the container unit doesn't resolve (seen on mobile), never exceed the stage.
          maxWidth: "100%",
        }}
      >
        {photoDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local data URL from this device
          <img
            src={photoDataUrl}
            alt={t("stage.photoAlt")}
            onLoad={(event) => {
              const img = event.currentTarget;
              if (img.naturalWidth > 0) setPhotoRatio(img.naturalWidth / img.naturalHeight);
            }}
            className="absolute inset-0 h-full w-full rounded-xl object-contain"
          />
        ) : null}
        <svg
          viewBox="0 0 800 520"
          role="img"
          aria-label={t("stage.drawingAlt")}
          className={photoDataUrl ? "hidden" : "block h-full w-full"}
          preserveAspectRatio="xMidYMid meet"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <ellipse cx="400" cy="494" rx="330" ry="10" className="fill-ink opacity-10" />
          {/* wheels: outer rim + inner circle */}
          <g className={wheelStroke}>
            <circle cx="205" cy="345" r="148" strokeWidth="10" />
            <circle cx="595" cy="345" r="148" strokeWidth="10" />
            <circle cx="205" cy="345" r="126" strokeWidth="18" opacity="0.28" />
            <circle cx="595" cy="345" r="126" strokeWidth="18" opacity="0.28" />
          </g>
          {/* hubs / cassette */}
          <circle cx="205" cy="345" r="27" className="stroke-ink" strokeWidth="7" />
          <circle cx="205" cy="345" r="10" className={wheelStroke} strokeWidth="6" />
          <circle cx="595" cy="345" r="10" className={wheelStroke} strokeWidth="6" />
          {/* frame */}
          <g className="stroke-ink" strokeWidth="14">
            <path d="M205 345 L368 345" />
            <path d="M205 345 L330 168" />
            <path d="M368 345 L330 168" />
            <path d="M330 168 L548 190" />
            <path d="M368 345 L548 190" />
            <path d="M548 190 L562 234" />
            <path d="M562 234 L595 345" />
          </g>
          {/* seatpost + saddle */}
          <path d="M330 168 L318 128" className="stroke-ink" strokeWidth="11" />
          <path d="M260 120 L374 114 L358 134 L280 136 Z" className="fill-ink" />
          {/* stem + drop handlebar */}
          <path d="M548 190 L580 166" className="stroke-ink" strokeWidth="11" />
          <path
            d="M580 166 L642 158 q34 4 30 34 q-4 30 -36 28 q-26 -2 -22 -24"
            className="stroke-ink"
            strokeWidth="10"
          />
          {/* chain */}
          <g className="stroke-ink-muted" strokeWidth="4">
            <path d="M205 320 L350 316" />
            <path d="M230 368 L350 374" />
          </g>
          {/* crankset, crank arm, pedal */}
          <circle cx="368" cy="345" r="30" className="stroke-ink" strokeWidth="7" />
          <path d="M368 345 L404 396" className="stroke-ink" strokeWidth="10" />
          <path d="M388 402 L424 402" className="stroke-ink" strokeWidth="8" />
          {/* rear derailleur */}
          <path d="M205 345 L232 398 L258 386" className="stroke-ink" strokeWidth="7" />
          <circle cx="258" cy="386" r="10" className="stroke-ink" strokeWidth="5" />
        </svg>
        {markers.map((marker) => (
          <PartMarker
            key={marker.slot}
            index={marker.index}
            label={marker.label}
            active={marker.slot === activeSlot}
            position={marker.position}
            onSelect={() => onSelect(marker.slot)}
            onMove={onMarkerMove ? (pos) => onMarkerMove(marker.slot, pos) : undefined}
            onMoveEnd={onMarkerMoveEnd ? (pos) => onMarkerMoveEnd(marker.slot, pos) : undefined}
          />
        ))}
      </div>
    </section>
  );
}
