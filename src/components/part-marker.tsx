"use client";

interface PartMarkerProps {
  index: number;
  label: string;
  active: boolean;
  /** Position on the stage, in percent. */
  x: number;
  y: number;
  onSelect: () => void;
}

/** Numbered marker on the bike stage (velo-lab-ui: 36 px, active 44 px signal with halo). */
export function PartMarker({ index, label, active, x, y, onSelect }: PartMarkerProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onSelect}
      style={{ left: `${x}%`, top: `${y}%` }}
      className={
        active
          ? "absolute z-10 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-pill bg-signal font-mono text-sm font-semibold text-on-invert shadow-marker"
          : "absolute z-10 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-pill border border-ink bg-surface font-mono text-[13px] font-semibold text-ink"
      }
    >
      {index}
    </button>
  );
}
