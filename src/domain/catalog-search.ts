import { compactForm, normalizeTokens } from "./matching";
import type { Catalog, Component, Slot } from "./schemas";

/**
 * Catalog search for manual part entry (SPEC §6.1): the rider types brand / model / code
 * and picks the real catalog part, so weight and price stay sourced. Reuses the matching
 * normalisation (accents, punctuation, compact codes like "XG1270").
 */

function componentText(component: Component): string {
  return `${component.brand} ${component.model}`;
}

export function searchCatalog(catalog: Catalog, slot: Slot, query: string, limit = 8): Component[] {
  const inSlot = catalog.filter((component) => component.slot === slot);
  const tokens = normalizeTokens(query);
  if (tokens.length === 0) return inSlot.slice(0, limit);
  const compactQuery = compactForm(query);
  return inSlot
    .map((component) => {
      const text = componentText(component);
      const componentTokens = new Set(normalizeTokens(text));
      const compact = compactForm(text);
      let score = 0;
      for (const token of tokens) {
        if (componentTokens.has(token)) score += 2;
        else if ([...componentTokens].some((candidate) => candidate.startsWith(token))) score += 1;
      }
      if (compactQuery.length >= 3 && compact.includes(compactQuery)) score += 3;
      return { component, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.component.model.localeCompare(b.component.model))
    .slice(0, limit)
    .map((entry) => entry.component);
}
