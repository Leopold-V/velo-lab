import type { Bike, Catalog, Component, ComponentOf, Slot } from "@/domain/schemas";
import { isComponentOf } from "@/domain/schemas";

/**
 * What a bike slot resolves to:
 * - "component": matched to a catalog component of that slot;
 * - "unknown": on the bike but unidentified, or pointing to a missing / wrong-slot catalog id;
 * - "absent": not on the bike at all (e.g. no front derailleur on a 1x).
 */
export type ResolvedPart<S extends Slot = Slot> =
  | { kind: "component"; component: ComponentOf<S> }
  | { kind: "manual"; brand: string; model: string }
  | { kind: "unknown" }
  | { kind: "absent" };

export function findComponent(catalog: Catalog, id: string): Component | undefined {
  return catalog.find((component) => component.id === id);
}

export function resolvePart<S extends Slot>(
  bike: Bike,
  catalog: Catalog,
  slot: S,
): ResolvedPart<S> {
  const part = bike.parts[slot];
  if (part === undefined) return { kind: "absent" };
  if ("manual" in part) return { kind: "manual", brand: part.brand, model: part.model };
  if ("unknown" in part) return { kind: "unknown" };
  const component = findComponent(catalog, part.componentId);
  if (component === undefined || !isComponentOf(component, slot)) return { kind: "unknown" };
  return { kind: "component", component };
}

/** A copy of the bike with one slot set to a catalog component (the saved bike is untouched). */
export function swapPart(bike: Bike, slot: Slot, componentId: string): Bike {
  return { ...bike, parts: { ...bike.parts, [slot]: { componentId } } };
}
