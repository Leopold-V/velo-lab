---
name: velo-lab-ui
description: Velo Lab's visual design rules ("Minimal workshop"). Use before building or changing any UI in this repo — pages, components, styling, copy on screen — and to review UI for quality and "AI slop".
---

# Velo Lab UI

Velo Lab is a digital garage for road cyclists. Cyclists notice details and care about bike
aesthetics: the UI must feel like premium bike-brand engineering — a clean, well-lit workshop —
never like a generic AI template.

Full design system (tokens, components with previews, brand book):
https://claude.ai/artifact/SapC51TgnNAjJ94xQ6aM5i — the tokens in `src/app/globals.css` mirror it.

## Before you write UI

1. Read `docs/SPEC.md` for the flow you are building.
2. Use only the tokens below via Tailwind utilities. Never a raw hex value, never a new colour.
3. Build mobile first (375 px), then widen. Check both light and dark.

## Tokens → Tailwind

| Role            | Utility                                                                             | Use                                                                                     |
| --------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Page            | `bg-ground`                                                                         | the workshop floor                                                                      |
| Panels, cards   | `bg-surface`                                                                        | header, swap panel, cards                                                               |
| Bike stage      | `bg-surface-sunken`                                                                 | behind the bike photo; quiet wells                                                      |
| Unfit option    | `bg-surface-disabled` + `border-dashed`                                             | options that don't fit                                                                  |
| Hairlines       | `border-line`                                                                       | rows, card and chip borders                                                             |
| Text            | `text-ink` / `text-ink-muted` / `text-ink-body`                                     | main / brands, labels, eyebrows / explanations                                          |
| Accent          | `bg-signal`, `border-signal`                                                        | the ONE focused thing (selected part, active marker, chosen option)                     |
| Accent as text  | `text-signal-ink`                                                                   | readable orange text                                                                    |
| Selected option | `bg-signal-tint`                                                                    | behind the chosen swap card                                                             |
| Fit status      | `text-positive` / `text-warning` / `text-negative`                                  | always with icon + words                                                                |
| Totals bar      | `bg-invert-surface text-on-invert`, `text-on-invert-muted`, `text-on-invert-signal` | pinned bar                                                                              |
| Fonts           | `font-display` (Archivo) / `font-sans` (Inter) / `font-mono` (JetBrains Mono)       | titles / text / every number                                                            |
| Radius          | `rounded-sm` 4 · `rounded-md` 6 · `rounded-lg` 8 · `rounded-xl` 10 · `rounded-pill` | tags · buttons · cards · bike stage · chips, markers                                    |
| Shadow          | `shadow-marker`                                                                     | ONLY the active part marker's halo                                                      |
| Spacing         | Tailwind default scale (4 px steps)                                                 | `p-4` = 16 px card padding, `p-8` panel padding, `px-10` desktop margins, `px-4` mobile |

## Rules

1. **The bike is the hero.** The rider's real photo (or a real photo of a similar model) on the
   `bg-surface-sunken` stage gets the most space. The UI frames it and stays quiet.
2. **Numbers are the product.** Every weight, price and delta: `font-mono` (tabular), with its unit,
   right-aligned in lists. Deltas carry a sign with a true minus: `−420 g`, `+€1,099`.
   Thousands separators: `1,900 g`. Kilograms with two decimals: `8.62 kg`.
3. **One accent.** If two things on screen are orange, one is wrong.
4. **Borders, not shadows.** Separate with `border-line` and the ground → surface step.
5. **Status = icon + words + colour.** ✓ "Fits your bike", ⚠ "needs …", ✕ "Doesn't fit · reason".
   The status comes from `src/domain/compatibility`, never from the AI.
6. **Brand above model.** Brand in `text-sm text-ink-muted`, model in semibold below it.
7. **One `font-display` title per screen.** Eyebrows are `font-mono text-xs uppercase tracking-[0.12em] text-ink-muted`.
8. **Touch targets ≥ 44 px.** Buttons are 48 px tall.
9. **Real elements.** `<button>`, `<a href>`, `<label>` + `<input>`; `aria-label` on icon-only
   buttons; `aria-pressed` on toggles. Visible focus (already global).

## Components (names from the design system)

- **Button** — primary: `bg-ink text-surface`; secondary: `border border-ink`. h-12, `rounded-md`,
  `font-semibold`. One primary per panel. Labels are verbs ("Preview on my bike").
- **SortChip** — `rounded-pill border border-line h-9 px-3 text-[13px]`; pressed: `bg-ink text-surface`.
- **PartRow** — brand (muted) + model left, weight (`font-mono`) right, `border-b border-line py-2.5`.
  Active: `text-signal-ink font-semibold`. Unknown parts: "Unknown" + "— g", excluded from totals.
- **PartMarker** — numbered circle on the bike: 36 px, `bg-surface border-ink`; active: 44 px
  `bg-signal text-on-invert shadow-marker`. A `<button>` with `aria-label`.
- **SwapCard** — brand/model left, deltas right (weight saved in `text-positive`), FitBadge below.
  Selected: `border-2 border-signal bg-signal-tint`. Unfit: dashed, muted, still listed.
- **FitBadge** — 14 px stroke icon + text, `text-[13px]`, status colour.
- **TotalsBar** — pinned bottom, `bg-invert-surface`; label / value (`font-mono text-[22px]`);
  preview shows "before → after" with after in `text-on-invert-signal` and "Preview · not saved".

## Copy

Write like a friendly expert mechanic: short, precise, calm. Correct cycling words (freehub,
thru-axle, hookless, 12-speed) plus the consequence in plain language.
Good: "Same thru-axles and Shimano freehub as yours, so your cassette and rotors carry over."
Never: "✨ Great choice! Our AI found the perfect wheels!"

## Anti-slop checklist (review every UI change against it)

- [ ] No gradients, glows, glassmorphism, purple, neon.
- [ ] No coloured left-border cards, no drop shadows on cards.
- [ ] No emoji, sparkles, "AI-powered" badges, robots or magic wands. Icons are thin functional strokes only.
- [ ] No centered hero with a blob, no stock photos of smiling cyclists.
- [ ] Every number is `font-mono` with a unit; no made-up spec (data comes from `data/` with a source).
- [ ] Only one orange thing in focus.
- [ ] Text contrast ≥ 4.5:1 in light AND dark (use the token pairs as documented).
- [ ] Works at 375 px; touch targets ≥ 44 px; keyboard reachable with visible focus.
- [ ] Copy reads like a mechanic, not a marketer.
