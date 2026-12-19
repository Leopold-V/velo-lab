"use client";

import { useRef } from "react";

import type { PartPosition } from "@/domain/identification";
import { clampMarkerPosition } from "@/domain/marker-positions";
import { useI18n } from "@/lib/i18n";

interface PartMarkerProps {
  index: number;
  label: string;
  active: boolean;
  /** Position on the stage, as fractions of the photo (0..1). */
  position: PartPosition;
  onSelect: () => void;
  /** When set, the marker can be dragged (or arrow-keyed) to correct its position. */
  onMove?: (position: PartPosition) => void;
  /** Called once when a drag/keyboard correction ends, so the parent can persist. */
  onMoveEnd?: (position: PartPosition) => void;
}

/**
 * Numbered marker on the bike stage (velo-lab-ui: signal + halo when active).
 * 44 px touch target; draggable via pointer events when onMove is set, with
 * touch-action none so dragging never scrolls the page. Arrow keys nudge a
 * focused marker (Shift for bigger steps).
 */
export function PartMarker({
  index,
  label,
  active,
  position,
  onSelect,
  onMove,
  onMoveEnd,
}: PartMarkerProps) {
  const { t } = useI18n();
  const drag = useRef<{ pointerId: number; moved: boolean; last: PartPosition } | null>(null);

  function positionFromEvent(event: React.PointerEvent<HTMLButtonElement>): PartPosition | null {
    const stage = event.currentTarget.parentElement;
    if (!stage) return null;
    const rect = stage.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return clampMarkerPosition({
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    });
  }

  return (
    <button
      type="button"
      aria-label={onMove ? t("marker.drag", { label }) : label}
      aria-pressed={active}
      onClick={() => {
        // A drag ends with a click event; only plain taps select.
        if (!drag.current?.moved) onSelect();
      }}
      onPointerDown={(event) => {
        if (!onMove) return;
        drag.current = { pointerId: event.pointerId, moved: false, last: position };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!onMove || !drag.current || drag.current.pointerId !== event.pointerId) return;
        const next = positionFromEvent(event);
        if (!next) return;
        if (Math.abs(next.x - position.x) + Math.abs(next.y - position.y) > 0.002) {
          drag.current.moved = true;
        }
        drag.current.last = next;
        onMove(next);
      }}
      onPointerUp={(event) => {
        if (!drag.current || drag.current.pointerId !== event.pointerId) return;
        const { moved, last } = drag.current;
        // Keep `moved` readable by the click handler that fires right after pointerup.
        setTimeout(() => {
          drag.current = null;
        }, 0);
        if (moved) onMoveEnd?.(last);
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onKeyDown={(event) => {
        if (!onMove) return;
        const step = event.shiftKey ? 0.05 : 0.01;
        const delta: Record<string, PartPosition> = {
          ArrowLeft: { x: -step, y: 0 },
          ArrowRight: { x: step, y: 0 },
          ArrowUp: { x: 0, y: -step },
          ArrowDown: { x: 0, y: step },
        };
        const move = delta[event.key];
        if (!move) return;
        event.preventDefault();
        const next = clampMarkerPosition({ x: position.x + move.x, y: position.y + move.y });
        onMove(next);
        onMoveEnd?.(next);
      }}
      style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%` }}
      className={`absolute z-10 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center rounded-pill font-mono text-sm font-semibold ${
        onMove ? "cursor-grab active:cursor-grabbing" : ""
      } ${active ? "bg-signal text-on-invert shadow-marker" : "border border-ink bg-surface text-ink"}`}
    >
      {index}
    </button>
  );
}
