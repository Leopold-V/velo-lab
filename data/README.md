# Catalog data

The parts catalog Velo Lab uses for weights, prices and compatibility. Every number shown in the
app comes from here, and every entry says where it came from (docs/SPEC.md §5: no invented numbers).

## Files

| File                                                              | Slots                                                                        |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `catalog/drivetrain-shimano.json`, `catalog/drivetrain-sram.json` | cassette, chain, crankset, rearDerailleur, frontDerailleur, shifters, brakes |
| `catalog/wheels.json`                                             | wheelset                                                                     |
| `catalog/tires.json`                                              | tires                                                                        |
| `catalog/cockpit.json`                                            | handlebar, stem, seatpost, saddle, pedals                                    |

Each file is a JSON array of components matching `componentSchema` (`src/domain/schemas/component.ts`).
`src/lib/catalog.test.ts` validates every file in CI.

How to research and add parts step by step: `.claude/skills/catalog-research/SKILL.md`.

## Conventions

- **What one entry weighs and costs = what the slot holds on the bike:**
  - `wheelset`: front + rear wheel, without tires, cassette, rotors or skewers/axles.
  - `tires`: **two** tires (the source usually gives one: multiply by 2 and say so in the note).
  - `shifters`: the pair of shift/brake levers (for hydraulic disc: levers with their hoses as sold).
    When the maker only sells/weighs levers and calipers together (SRAM HRD "Shift-Brake System"),
    one `shifters` entry holds the whole system, with `specs.integratedBrakes`; no `brakes` entry.
  - `brakes`: front + rear calipers (disc: without rotors; rim: the pair of calipers).
  - `pedals`: the pair. Everything else: one part.
  - `msrpEur` follows the same quantity.
- **Weights:** the manufacturer's claimed weight, in grams, for the stated variant (size, gearing,
  crank length). If the manufacturer gives none, leave the part out rather than using a guess. A
  measured weight from another site may be added in a source note for comparison only.
- **Prices:** `msrpEur` = manufacturer's recommended retail price in euros, incl. VAT. Leave it out if
  no euro list price is published (no currency conversion).
- **Sources:** every entry has at least one source with `url`, `retrievedAt` (date the page was read)
  and a `note` saying what it backs, e.g. `"weight, specs"` or `"price (single tire ×2)"`. Use the
  manufacturer's own page whenever possible; a retailer page is acceptable for a price.
- **Ids:** lowercase slug starting with the brand: `shimano-cs-r8100-11-30`, `zipp-303-s`.
  One entry per sold variant that changes weight or compatibility (cassette ranges, tire widths).
- **Freehubs:** a wheelset's `freehubBodies` is the body standard it ships with; a cassette's
  `mount` is the body it is made for and `alsoFits` lists other bodies its maker says it fits.
- **Unsure?** Leave optional spec fields out (compatibility rules then answer "unknown") and never
  invent a value.

## Complete bikes (`bikes/*.json`)

Factory parts lists, used to fill the garage once the rider confirms their bike. One entry per
version and model year (schema: `src/domain/schemas/bike-build.ts`).

- `family` is the text on the frame; its first word must be readable on the bike.
- Use `componentId` only when the source names that exact variant (range, width, generation).
  Otherwise give `brand` + `model`: the app shows the name and no weight.
- Don't copy weights from the bike's spec page: they are often per bike size or converted.
- Leave out anything the source does not list, and say so in the source note.
