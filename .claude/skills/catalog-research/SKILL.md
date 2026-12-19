---
name: catalog-research
description: How to add or update parts in Velo Lab's catalog (data/catalog/*.json) with sourced weights, prices and specs. Use for "add brand X", "add the new groupset", "refresh prices", "fix this part's data", or any change under data/.
---

# Catalog research

Velo Lab's promise is **no invented numbers**: every weight, price and spec on screen comes from
`data/catalog/*.json`, and every entry says where it came from. This skill is the method used to
build the first 109 parts, written down so any agent can add a brand or refresh data the same way
and produce a PR the owner can review quickly.

Read first: `data/README.md` (conventions: quantities, ids, freehubs, shift-brake systems),
`src/domain/schemas/component.ts` (the exact fields per slot), and the existing note for the
category in `docs/research/`.

## 1. Scope the batch

- One PR = one brand or one category (e.g. "Campagnolo Super Record Wireless", "Continental tires").
  Small batches review faster and conflict less.
- Start from what riders actually own: current and previous generation of popular groups, the
  common gearings/widths. Skip one-off OEM variants.
- If `docs/HANDOFF.md` or an issue lists parts that identification could not match, do those first.

## 2. Find sources, in this order

1. **The manufacturer's own product page or tech sheet** (weights, specs, euro RRP when shown).
2. **The manufacturer's official spec sheet / dealer manual / press kit**, even when hosted
   elsewhere (say where in the note).
3. **A major retailer page** (bike24, bike-discount.de, rosebikes, Alltricks…) only for a price, or
   for a weight the page explicitly labels as the manufacturer's figure. Say so in the note.

Never use forum posts, review-site scale weights (except as a "for comparison" note), AI answers,
or your own memory. If two sources disagree, keep the manufacturer's value and record the other in
the research note.

Practical: the shell cannot reach most websites; use the web search and fetch tools. Fetch
summaries can mix up table columns: when a number matters (weight tables!), ask the fetch tool
for that exact row and column again, and compare with a second source when possible.

## 3. Write the entries

For each sold variant that changes weight or compatibility (cassette range, tire width, crank
length where weight is given):

- `id`: lowercase slug starting with the brand (`campagnolo-cs-super-record-wl-11-29`); never
  rename an existing id (saved garages reference it).
- `weightG`: claimed weight for the stated variant and the slot's quantity (tires and pedals are
  **pairs**: multiply and say "×2" in the note). No claimed weight → leave the part out.
- `msrpEur`: euro RRP incl. VAT for the same quantity; no euro price published → omit it (no
  currency conversion).
- `specs`: only fields you saw in a source. Unsure → leave the optional field out; the rules then
  answer "unknown", which is honest. Never guess a standard (freehub body, rotor mount, axle).
- `sources`: at least one `{ url, retrievedAt: "<today YYYY-MM-DD>", note: "weight, specs" }`.
  The note says what this URL backs.

If the schema cannot express something (a new standard, a combined unit), stop and propose a
schema or `docs/SPEC.md` change to the owner instead of bending the data.

## 4. Write or update the research note

`docs/research/catalog-<brand-or-category>.md`, same shape as the existing ones:
**Method** (sources used, date), **Coverage**, **Left out** (and why), **To double-check**
(disagreements, retailer RRPs, missing model codes). This is how the next agent knows what was
already read without re-reading it.

## 5. Check and ship

- `npm run test` — `src/lib/catalog.test.ts` validates every file (schema, unique ids, sources).
- `npm run check` must pass; then `npm run format` if needed.
- Spot-check in the app (`npm run dev`): the part appears in `/catalog`, `/compare` reads well, and a
  swap on the demo bike gives the compatibility result you expect.
- Branch `data/<brand>` (or `chore/catalog-…`), one PR, filled template. In the PR body list: parts
  added, sources used, and every "to double-check" item, so the owner reviews the doubts, not
  every number.

## Refreshing existing data

- **Prices:** re-read the source (or, once enabled, the Tavily offer search), update `msrpEur`
  and `retrievedAt`, note any change > 10 % in the PR.
- **Dead links:** replace with the current page or an archived copy, keep the same value only if
  the new page confirms it.
- **New generation released:** add new ids; keep the old ones (riders still own them).

## Never

- Invent, estimate, average or convert a number.
- Copy text from sources into notes beyond a few words; paraphrase.
- Put photos or personal data in `data/`.
