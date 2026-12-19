"use client";

import type { Slot } from "@/domain/schemas";
import { PartMarker } from "./part-marker";

export interface StageMarker {
  slot: Slot;
  index: number;
  label: string;
  x: number;
  y: number;
}

interface BikeStageProps {
  markers: StageMarker[];
  activeSlot: Slot;
  onSelect: (slot: Slot) => void;
}

/**
 * The bike stage. Until photo onboarding lands, a fine-line SVG road bike drawn in code stands
 * in for the rider's photo (SPEC §6.2); markers sit on the parts either way.
 */
export function BikeStage({ markers, activeSlot, onSelect }: BikeStageProps) {
  return (
    <section
      aria-label="Bike"
      className="relative overflow-hidden rounded-xl border border-line bg-surface-sunken"
    >
      <svg
        viewBox="0 0 640 360"
        role="img"
        aria-label="Road bike, drive side"
        className="block h-auto w-full text-ink"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* wheels */}
        <circle cx="150" cy="262" r="82" strokeWidth="5" />
        <circle cx="490" cy="262" r="82" strokeWidth="5" />
        <circle cx="150" cy="262" r="70" strokeWidth="1.5" opacity="0.45" />
        <circle cx="490" cy="262" r="70" strokeWidth="1.5" opacity="0.45" />
        {/* spokes */}
        {[0, 45, 90, 135].map((angle) => (
          <g key={angle} strokeWidth="1" opacity="0.35">
            <line
              x1={150 - 78 * Math.cos((angle * Math.PI) / 180)}
              y1={262 - 78 * Math.sin((angle * Math.PI) / 180)}
              x2={150 + 78 * Math.cos((angle * Math.PI) / 180)}
              y2={262 + 78 * Math.sin((angle * Math.PI) / 180)}
            />
            <line
              x1={490 - 78 * Math.cos((angle * Math.PI) / 180)}
              y1={262 - 78 * Math.sin((angle * Math.PI) / 180)}
              x2={490 + 78 * Math.cos((angle * Math.PI) / 180)}
              y2={262 + 78 * Math.sin((angle * Math.PI) / 180)}
            />
          </g>
        ))}
        {/* frame: rear triangle, down tube, top tube, seat tube */}
        <path d="M150 262 L268 262 L228 128 Z" />
        <path d="M268 262 L442 140 L228 128" />
        <path d="M442 140 L456 118" />
        {/* fork + steerer */}
        <path d="M442 140 L490 262" />
        <path d="M456 118 L448 104" />
        {/* stem + drop handlebar */}
        <path d="M448 104 L472 100" />
        <path d="M472 100 q26 2 24 24 q-2 20 -22 18 q-16 -2 -13 -16" />
        {/* seatpost + saddle */}
        <path d="M228 128 L220 104" />
        <path d="M188 102 L248 98" strokeWidth="5" />
        {/* crankset, chainrings, crank arm, pedal */}
        <circle cx="268" cy="262" r="26" />
        <circle cx="268" cy="262" r="17" strokeWidth="1.5" opacity="0.6" />
        <path d="M268 262 L292 292" />
        <path d="M280 294 L306 294" strokeWidth="5" />
        {/* cassette + rear derailleur */}
        <circle cx="150" cy="262" r="20" strokeWidth="2" />
        <circle cx="150" cy="262" r="12" strokeWidth="1.5" opacity="0.6" />
        <path d="M150 262 L166 300 L182 292" strokeWidth="2.5" />
        <circle cx="182" cy="292" r="7" strokeWidth="2" />
        {/* front derailleur */}
        <path d="M252 222 L262 244" strokeWidth="2.5" />
        {/* chain */}
        <path d="M150 243 L262 237" strokeWidth="1.5" opacity="0.7" />
        <path d="M176 286 L252 282" strokeWidth="1.5" opacity="0.7" />
        {/* ground */}
        <path d="M40 346 L600 346" strokeWidth="1.5" opacity="0.35" />
      </svg>
      {markers.map((marker) => (
        <PartMarker
          key={marker.slot}
          index={marker.index}
          label={marker.label}
          active={marker.slot === activeSlot}
          x={marker.x}
          y={marker.y}
          onSelect={() => onSelect(marker.slot)}
        />
      ))}
    </section>
  );
}
