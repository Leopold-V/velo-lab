# Velo Lab — Product & Technical Spec

> Status: **v0.2 draft** · Owner: Leopold-V · Last updated: 2026-12-19
> Deadline: Nebius AI Builder Hackathon, **2027-03-11 12:00 PT (21:00 Paris)**. Target submission: 2027-03-10.

## 1. Summary

**Snap your bike, then try any upgrade before you spend a euro.**

Velo Lab is a digital garage for road cyclists. The user photographs their bike; a vision-language
model (VLM) identifies its main components. The bike appears as an interactive view of the rider's
own photo, with clickable markers on each part, plus its total weight and value. The user can swap any component for an alternative and instantly see the
change in weight and price, with compatibility warnings and links to the best current prices.

## 2. Problem

- Cyclists spend hours in forums and spreadsheets comparing upgrades ("how much would carbon
  wheels save me?").
- Most riders don't know the exact model of their parts, which makes buying replacements hard.
- Compatibility (speeds, freehub standards, brake types, axles) is confusing; buying the wrong
  part is common and costly.

## 3. Target users

- **Primary:** enthusiast road cyclists who maintain and upgrade their own bike.
- **Secondary:** beginners and commuters who need a replacement part and don't know what to buy.

## 4. Goals and non-goals

### Goals (hackathon MVP)

1. Identify the main components of a road bike from photos, with the user confirming each one.
2. Show the bike (the rider's real photo) with clickable part markers, total weight and estimated value.
3. Let the user swap components and see weight and price deltas instantly.
4. Warn about incompatible swaps, with a plain-language explanation.
5. Show where to buy each part, with price, retailer, source link and date.

### Non-goals (MVP)

- Gravel, MTB, e-bikes, track (road only).
- 3D visualisation.
- User accounts, social features, sharing.
- Wear detection from photos (not reliable enough; see §12).
- Price alerts and purchase history (listed as future work).
- Checkout or affiliate integration.

## 5. Key principles

1. **No invented numbers.** Every weight and price shown comes from the catalog or a price offer
   with a stored source URL and date. The AI identifies and explains; it never supplies specs.
2. **Deterministic compatibility.** Compatibility is decided by tested code rules. The text model
   only explains the result in plain language.
3. **The user has the last word.** Every AI identification is shown with a confidence level and
   can be corrected in one tap.
4. **Small and polished beats broad.** A narrow catalog that is correct is better than a large one
   that isn't.

## 6. User flows

### 6.1 Onboarding: photograph the bike

1. User opens the app → "Add my bike".
2. Uploads a drive-side photo of the whole bike (required — chain side facing the camera,
   that is where the markings are) and optional labelled close-ups (wheels, drivetrain,
   cockpit, other), 6 photos in total across the whole loop. Each photo is identified
   separately and merged: most confident reading per slot, marker positions only from the
   whole-bike photo, provenance kept. Only the main photo is kept for the garage.
3. App strips EXIF metadata (including GPS) client-side before upload.
4. VLM returns one identification per slot (see §8). App matches each to the catalog.
5. **Bike first, then parts.** The frame text gives the model ("Canyon Ultimate CF SL") and the parts
   read choose between its versions (SRAM or Shimano). The review screen asks "Is this your bike?"
   with the versions still possible; it is preselected only when the photo clearly points to one.
   Confirming fills the factory parts, labelled "factory part, please check". A part whose photo
   reading shows another brand or model stays as read (the rider changed it), except that the
   confirmed groupset is only overruled by a sure catalog match. The rider can always pick from the
   full list or say "another bike".
6. Review screen: each slot shows the match, its confidence, and a "Change" button.
   - High confidence: pre-selected.
   - Low confidence, ambiguous/no catalog match, or a missing key part (wheelset, rear
     derailleur, cassette, crankset): app asks for a targeted close-up of that part with
     framing advice, re-identifies it and merges — or the user ignores it. Never blocking.
   - Every part can also be entered by hand: catalog search (brand/model/code) picks the
     real sourced part, or free-text brand + model when absent from the catalog — a manual
     part with unknown weight (— g, excluded from totals, "manual entry" badge). Absent
     slots can be added by hand too.
7. User confirms → bike is saved to the garage.

### 6.2 Garage view

- The rider's own drive-side photo on the bike stage, with a numbered marker on each identified
  part. Marker positions come from the identification step as fractions of the photo
  (centre of each part), so they follow the real framing; the stage keeps the photo's aspect
  ratio (no crop) and the rider can drag any marker to correct it, corrections are saved
  with the garage. Precision of the model positions is to validate with the real key (§16).
  A real photo is a deliberate choice: cyclists are attached to how their bike looks, and a generic
  drawing would feel fake. Markers are keyboard-focusable buttons; the part list below mirrors them.
- Visual design follows the Velo Lab design system ("Minimal workshop"), mirrored in
  `src/app/globals.css` and `.claude/skills/velo-lab-ui/SKILL.md`.
- Summary bar: total weight (g/kg), total value (€), number of unidentified slots.
- Unknown slots are shown as such and excluded from totals (with a note).

### 6.3 Swap simulator

1. User clicks a slot (e.g. wheelset).
2. Panel lists alternatives from the catalog for that slot, sortable by price, weight, or
   price per gram saved.
3. Selecting one shows: Δ weight, Δ price (cost of the swap), compatibility status
   (✅ compatible / ⚠️ needs extra parts / ❌ incompatible) and a plain-language explanation.
4. "Preview on my bike" updates the part list, markers and totals without overwriting the saved bike
   (how the photo itself shows the swap is an open question, §16).
   The user can compare "current" vs "preview" and reset.

### 6.4 Where to buy

- For any component: up to 3 offers (retailer, price, shipping if known, link, "price as of" date).
- If offers are older than 7 days, show them as possibly outdated.

## 7. Data model

All external and AI data is validated with zod schemas in `src/domain/schemas`.

```ts
type Slot =
  | "wheelset"
  | "tires"
  | "cassette"
  | "chain"
  | "crankset"
  | "rearDerailleur"
  | "frontDerailleur"
  | "shifters"
  | "brakes"
  | "handlebar"
  | "stem"
  | "seatpost"
  | "saddle"
  | "pedals";

interface Component {
  id: string; // stable slug, e.g. "shimano-cs-r8100-11-30"
  slot: Slot;
  brand: string;
  model: string; // marketing name, e.g. "Ultegra R8100 11-30"
  modelCode?: string; // engraved code, e.g. "CS-R8100"
  weightGrams: number; // manufacturer claimed weight
  msrpEur?: number;
  specs: ComponentSpecs; // slot-specific, see §9
  sources: Source[]; // at least one, for weight and specs
}

interface Source {
  url: string;
  retrievedAt: string /* ISO date */;
  note?: string;
}

// A complete bike as sold (data/bikes/*.json). Factory parts point to the catalog only when the
// source names that exact variant; otherwise they carry a name and no weight.
interface BikeBuild {
  id: string;
  brand: string;
  family: string; // written on the frame, shared by several versions: "Ultimate CF SL"
  name: string; // "Ultimate CF SL 7 AXS"
  year: number;
  groupset: string;
  colors: string[];
  constraints: FrameConstraints;
  rotorMount?: "centerlock" | "6-bolt";
  parts: Partial<Record<Slot, { componentId: string } | { brand: string; model: string }>>;
  sources: Source[];
}

interface PriceOffer {
  componentId: string;
  retailer: string;
  priceEur: number;
  shippingEur?: number;
  url: string;
  retrievedAt: string;
}

interface Bike {
  id: string;
  name: string;
  frameWeightGrams?: number; // optional, entered by user
  constraints: FrameConstraints; // brake type, axle standards, max tire width
  rotorMount?: "centerlock" | "6-bolt"; // the disc rotors on the bike (no slot): from the photo, confirmed by the rider
  parts: Partial<
    Record<
      Slot,
      { componentId: string; factory?: true } | { unknown: true; label?: string; factory?: true }
    >
  >; // factory: from the parts list, not seen
}

// Every field optional: riders often don't know them; rules then answer "unknown".
interface FrameConstraints {
  brakeType?: "rim" | "disc";
  frontAxle?: AxleStandard; // e.g. "qr-100", "thru-12x100"
  rearAxle?: AxleStandard; // e.g. "qr-130", "thru-12x142"
  maxTireWidthMm?: number;
}
```

**Component specs** (`ComponentSpecs`, a zod discriminated union on `slot`; full definitions in
`src/domain/schemas/component.ts`). Required fields define the part; optional fields may be missing
from the source.

| Slot            | Specs                                                                                                                                                                                                                                                           |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| wheelset        | `brakeType`, `rotorMount?` (disc only), `frontAxle`, `rearAxle`, `freehubBodies` (the freehub body standard(s) the supplied freehub is), `alternativeFreehubBodies?`, `rimInternalWidthMm?`, `recommendedTireWidthMm?` {min,max}, `hookless?`, `tubelessReady?` |
| tires           | `widthMm` (nominal), `tubelessReady?`                                                                                                                                                                                                                           |
| cassette        | `speeds`, `mount` (body it is made for: `shimano-hg-11`, `sram-xdr`, `campagnolo-n3w`…), `alsoFits?` (other bodies the maker says it fits), `smallestCog`, `largestCog`                                                                                         |
| chain           | `speeds`                                                                                                                                                                                                                                                        |
| crankset        | `speeds?`, `chainrings?`, `crankLengthMm?`                                                                                                                                                                                                                      |
| rearDerailleur  | `speeds`, `shiftingSystem` (e.g. `shimano-di2-12`, `sram-axs-12`), `maxCog?`                                                                                                                                                                                    |
| frontDerailleur | `speeds?`, `shiftingSystem`                                                                                                                                                                                                                                     |
| shifters        | `speeds`, `shiftingSystem`, `integratedBrakes?` (brake specs when the entry is a complete shift-brake system: levers + calipers weighed and priced as one, e.g. SRAM HRD; the bike's brakes slot is then "included")                                            |
| brakes          | `brakeType`, `rotorMount?` (disc only: the rotors specified with the brake set; rotors have no slot of their own)                                                                                                                                               |
| others          | none yet (handlebar, stem, seatpost, saddle, pedals)                                                                                                                                                                                                            |

**Shift-brake systems.** Some makers (SRAM HRD) sell and weigh both levers and both calipers as one
system, with no separate weights. Such an entry lives in the `shifters` slot with
`integratedBrakes`. The bike's `brakes` slot then resolves to "included": it is not counted in the
totals (the system's weight and price already include it), is not "unidentified", and the brake
rules (brake type, rotor mount) use the system's `integratedBrakes`. Swapping the shifters to or
from a system also re-checks the brakes; replacing a system by levers only leaves the brakes
unknown until calipers are chosen.

A slot absent from `Bike.parts` is not on the bike (e.g. no front derailleur on a 1x); a part
`{ unknown: true }` is on the bike but unidentified.

**Storage (MVP):**

- Catalog and price offers: versioned JSON files in `data/` (reviewable in PRs), loaded at build
  time. Move to a database only if the catalog outgrows this.
- User garage: browser `localStorage` (no accounts in MVP), wrapped in a small storage module
  with schema validation and a version number for migrations.

**Initial catalog scope:** ~50–100 road components across wheelsets, tires, cassettes, chains,
cranksets, derailleurs, shifters/brakes, saddles, handlebars, seatposts. Shimano 105/Ultegra/
Dura-Ace (11- and 12-speed), SRAM Rival/Force/Red AXS, plus common wheels, tires and saddles.

## 8. AI pipeline (Nebius Token Factory)

### 8.1 Identification (VLM)

- **Model:** Nemotron 3.5 Super VL on Token Factory (required for the NVIDIA bonus). Fallback:
  another Token Factory VLM, configured via `NEBIUS_VISION_MODEL`.
- **Input:** 1 whole-bike photo + 0–5 close-ups, resized client-side (max 1280 px long edge,
  JPEG), EXIF stripped. The whole-bike photo also comes with 4 overlapping crops of the original
  (each up to 1280 px), because the model cannot read small markings such as tire sidewalls on the
  full view. Crops are dropped when the request would exceed the upload limit.
- **Output:** strict JSON, validated with zod:

```ts
interface Identification {
  slot: Slot;
  brand: string | null;
  model: string | null;
  modelCode: string | null; // text read from markings, if visible
  speeds: number | null; // drivetrain parts
  confidence: "high" | "medium" | "low";
  evidence: string; // what was seen, e.g. "'ULTEGRA' text on crank arm"
}
```

- The response is `{ "identifications": Identification[] }`, one entry per visible slot (wrapped
  in an object because JSON mode only guarantees a top-level object; a bare array is also accepted).
- The response may also carry `rotorMount: { mount: "centerlock" | "6-bolt" | null, confidence,
evidence }`: what the photos show about the disc rotors, which have no slot (splined lockring =
  Center Lock, six bolts = 6-bolt). Observations of several photos are merged (most confident known
  mount wins; equally confident disagreement → null). The review screen pre-fills a "Fixation des
  disques" choice with it (Center Lock / 6 trous / Je ne sais pas); the rider's answer is saved as
  `Bike.rotorMount`.
- The response also carries `markings: string[]`, the text read on the bike. It is matched against
  `data/bikes` (`src/domain/bike-matching`), returned to the browser, and never logged.
- **SRAM or Shimano?** Alongside, one closed question goes out twice (each brand named first once)
  with the enlarged drivetrain crop only. The brand counts only if both answers agree and rest on
  what was seen (battery on the front derailleur or not). It only narrows the versions of the
  recognised bike; it never names a part.
- Entries for something that has no slot (e.g. "frame") are ignored; the rest of the answer is kept.
- Naming rule: high confidence needs a marking the model quotes; two equally plausible brands →
  null. A confident wrong part is worse than an unknown one.
- Invalid JSON → one retry with the validation error fed back; then treat slot as unknown.
- **Catalog matching:** deterministic fuzzy match on brand + modelCode + model
  (`src/domain/matching`). The VLM never picks catalog IDs directly.

### 8.2 Explanations (text model)

- **Deterministic first (built):** `src/domain/explanations.ts` turns every `checkSwap` result into
  ordered sentences (i18n keys + typed params read from the catalog/frame data: axle standard,
  freehub mount, tire width…), worst first (incompatible → warning/extra parts → unknown → what
  carries over), merged to a few lines; `src/lib/explanation-text.ts` renders them in FR/EN. Every
  rule code and extra-part id has an explanation (enforced by types and tests). This works with no
  key and is what the swap panel shows.
- **Model (later):** a Token Factory text model, configured via `NEBIUS_TEXT_MODEL`, may only
  rephrase that structured explanation.
- **Input:** the structured compatibility result (§9), its deterministic explanation and the two
  components.
- **Output:** 1–3 plain-language sentences. Must not introduce numbers not present in the input.
- Results are cached by (componentA, componentB, bike constraints).

### 8.3 Guardrails

- All inference calls are server-side (Next.js route handlers); the API key never reaches the
  browser.
- Rate limit per client on AI routes (e.g. 20 identifications/hour) to protect credits.
- Log token usage per request (no photo content in logs).

## 9. Compatibility rules (MVP)

Implemented as pure functions in `src/domain/compatibility`, each with unit tests.
Each rule returns `ok | warning | incompatible | unknown` plus a machine-readable reason code
(e.g. `speeds-mismatch`) and, when relevant, machine-readable extra parts
(e.g. `freehub-body:sram-xdr`). `unknown` means data is missing: a rule never guesses.

| Rule              | Applies to                                           | Check                                                                                                                                                                                                                             |
| ----------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Drivetrain speeds | cassette, chain, shifters, rear derailleur, crankset | All drivetrain parts share the same number of speeds                                                                                                                                                                              |
| Freehub body      | cassette ↔ wheelset                                  | The cassette's mount or one of its `alsoFits` bodies is the wheel's freehub (or an available alternative freehub → warning)                                                                                                       |
| Shifting system   | shifters ↔ derailleurs                               | Same brand/protocol (e.g. Shimano Di2 12s, SRAM AXS)                                                                                                                                                                              |
| Brake type        | wheelset, brakes ↔ frame                             | Rim vs disc matches the frame                                                                                                                                                                                                     |
| Rotor mount       | wheelset ↔ rotors                                    | Hub vs rotors: the bike's own `rotorMount` when recorded (rotors stay when wheels or calipers change), else the brakes' specified rotors. Center Lock hub + 6-bolt rotors → adapter; 6-bolt hub + Center Lock rotors → new rotors |
| Axle standard     | wheelset ↔ frame                                     | QR vs 12 mm thru-axle, spacing                                                                                                                                                                                                    |
| Tire clearance    | tires ↔ frame                                        | Tire width ≤ frame max clearance                                                                                                                                                                                                  |
| Tire ↔ rim        | tires ↔ wheelset                                     | Tire width within the rim's recommended range                                                                                                                                                                                     |
| Cassette capacity | cassette ↔ rear derailleur                           | Largest cog ≤ derailleur max cog                                                                                                                                                                                                  |

A swap result (`checkSwap`) aggregates all rules touching the changed slot
(incompatible > warning > unknown > ok), lists every rule result and any extra parts needed. Rules
whose other slot is absent from the bike are skipped; an unidentified other slot gives `unknown`.

Details of the MVP rules:

- **Freehub body:** cross-compatibility comes from data: a wheelset lists its freehub body
  standard(s); a cassette lists the body it is made for (`mount`) plus any other body the maker says
  it fits (`alsoFits`); a fit only available with another freehub body → warning + extra part.
  Shimano road: the standard HG road body (`shimano-hg-11`) takes 11- and 12-speed road cassettes;
  the 12-speed-only HG L2 body (`shimano-hg-l2-12`, e.g. Dura-Ace WH-R9270) takes only the current
  12-speed road cassettes (CS-R9200, CS-R8101, CS-R7101, CS-HG710-12, which carry
  `alsoFits: ["shimano-hg-l2-12"]`), not 11-speed ones.
- **Brake type:** also checked between wheelset and brakes (useful when the frame's type is unknown).
- **Rotor mount:** 6-bolt rotors on a centerlock hub → warning (adapter); centerlock rotors on a
  6-bolt hub → warning (6-bolt rotors needed). Not applicable unless both are disc.
- **Tire ↔ rim:** hookless rim needs a tubeless-ready tire, and a tire below a hookless rim's
  minimum width is incompatible; otherwise outside the recommended range → warning.
- **Axle standard / tire clearance / cassette capacity / speeds / shifting:** any mismatch →
  incompatible (no conversion kits in the MVP).

## 10. Prices

- Offers come from 3–4 known EU retailers, fetched with the Tavily search/extract API by a script
  (`scripts/refresh-prices.ts`), validated, and written to `data/prices.json`.
- Refresh manually or on a schedule (GitHub Actions cron) before demos. Not fetched on every page
  view.
- Every offer shows its retrieval date. Prices are indicative; the retailer page is authoritative.
- **Swap cost (decision, 2026-12-19):** until price offers exist, swap cost and bike value use the
  manufacturer's list price (`msrpEur`), labelled "list price" in the UI. From week 9, swap cost
  uses the best current offer (lowest price + shipping when known) and falls back to the list
  price when no offer is found; the UI always says which one it shows and, for an offer, the
  retailer and date (e.g. "€1,099 at Bike24 · 3 days ago").

## 11. Non-functional requirements

- **Mobile first:** onboarding happens on a phone in a garage. Usable at 375 px width.
- **Performance:** garage view and swaps are instant (client-side computation). Identification
  target < 20 s.
- **Privacy:** EXIF/GPS is stripped before upload. Photos are processed in memory on the server
  and never stored there; the copy shown in the garage stays on the rider's device (browser
  storage). No accounts, no tracking.
- **Accessibility:** part markers are keyboard-focusable buttons with labels; colour is never
  the only signal for compatibility status.
- **Reliability:** the app runs without AI (manual part selection) if Token Factory is down.

## 12. Evaluation

The identification step is the main technical risk; measure it.

- **Dataset:** `eval/` with ≥ 20 labelled photos (own bike, friends', bike shop), each with
  ground-truth brand/model per visible slot. Photos must be our own or used with permission.
- **Script:** `npm run eval` runs identification on the dataset and reports brand accuracy,
  model accuracy and per-slot results, plus average latency and token cost. Photos, labels and
  results are git-ignored (the repo is public); guide in `eval/README.md`.
- **Matching:** names are compared ignoring case, spaces, accents and punctuation; a matching
  engraved model code counts as a correct model.
- **MVP targets:** ≥ 85 % brand accuracy and ≥ 60 % model accuracy on visible drivetrain parts.
  Below target → lean harder on close-up prompts and user confirmation.
- Results are published in the README (counts towards the "technological implementation" score).

## 13. Architecture

```
src/
  app/             UI routes and route handlers (Next.js App Router)
    api/identify/  POST photos → identifications (server-only)
    api/explain/   POST swap result → explanation (server-only)
  components/      React UI components (bike stage, swap panel, review screen…)
  domain/          Pure business logic, no I/O: schemas, compatibility, matching, totals
  lib/             Infrastructure: env, Token Factory client, storage, rate limiting
data/              Catalog and price offers (JSON, versioned)
eval/              Labelled photos + evaluation script
scripts/           Maintenance scripts (price refresh, catalog validation)
docs/              This spec and decision records
```

- **Hosting:** Vercel (frontend + route handlers). **Inference:** Nebius Token Factory (direct API
  calls, satisfying the hackathon requirement). **Prices:** Tavily (scripts only).

## 14. Milestones

| Week | Dates        | Milestone                                                                     |
| ---- | ------------ | ----------------------------------------------------------------------------- |
| 1    | Dec 19–27    | Repo, CI, spec ✅ · credits · VLM feasibility test on ~20 photos              |
| 2    | Dec 28–Jan 3 | Domain schemas · catalog v1 (~50 parts) · catalog validation script           |
| 3–4  | Jan 4–17     | Photo onboarding: upload, EXIF strip, identification, matching, review screen |
| 5–6  | Jan 18–31    | Garage view: photo stage with part markers, totals, local storage             |
| 7–8  | Feb 1–14     | Swap simulator + compatibility rules + explanations                           |
| 9    | Feb 15–21    | Price offers + "where to buy"                                                 |
| 10   | Feb 22–28    | Polish, mobile QA, tests with real riders                                     |
| 11   | Mar 1–7      | Eval results, README, demo video (< 3 min)                                    |
| 12   | Mar 8–10     | Final checks and submission                                                   |

## 15. Risks

| Risk                                     | Impact | Mitigation                                                        |
| ---------------------------------------- | ------ | ----------------------------------------------------------------- |
| VLM can't identify parts reliably        | High   | Week-1 test; close-up prompts; one-tap manual correction          |
| Nemotron VL unavailable on Token Factory | Medium | Fallback VLM via env var; lose NVIDIA bonus only                  |
| Catalog data wrong or incomplete         | High   | Sources required per entry; validation script in CI; narrow scope |
| Price scraping messy                     | Medium | Few known retailers; show dates; manual refresh before demo       |
| Scope creep                              | High   | Non-goals in §4; anything new goes to "future work"               |
| Credits run out                          | Medium | Rate limiting, caching, request more via Discord                  |

## 16. Open questions

- Which VLM performs best on the week-1 test (Nemotron VL vs alternatives)?
- Do we need multiple photos per bike, or is one drive-side photo + optional close-ups enough?
- Should the frame weight be estimated from the model or always entered by the user?
- **Bike visual (to explore):** can the VLM locate each part precisely enough to place markers on the
  photo? Can an image-editing model show a swap on the rider's real photo (e.g. deeper carbon
  wheels) convincingly? Fallback: real photos of a similar stock model. 3D reconstruction from
  video and generic 2D drawings were considered and rejected (scope, and not "their" bike).

## 17. Future work

Price alerts, gravel/MTB support, wear tracking from ride data (FIT gear-change events), user
accounts and multiple bikes, sharing a build, affiliate links.
