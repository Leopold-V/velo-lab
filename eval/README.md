# Identification eval

This folder measures how well the vision model recognises the parts of a bike from photos
(see `docs/SPEC.md` §12). You label a set of photos once with the real parts, run one command, and
get the brand and model accuracy, per part, with latency and token usage.

> **Privacy.** The repository is public. Photos (`eval/photos/`), your labels (`eval/labels.json`)
> and the results (`eval/results/`) are git-ignored and never committed. Only use photos you took
> yourself or have permission to use. Before upload, the script resizes each photo (max 1600 px on
> the long edge, JPEG) and removes all metadata (EXIF, including GPS). Photos are sent only to
> Nebius Token Factory; they are never logged or saved in the results.

## 1. Set up your Token Factory key (once)

1. Copy `.env.example` to `.env.local` at the root of the repo (skip if you already have one).
2. In `.env.local`, fill in:
   - `NEBIUS_API_KEY`: your key from <https://tokenfactory.nebius.com/project/api-keys>.
   - `NEBIUS_VISION_MODEL`: the exact id of the vision model, copied from the Token Factory model
     list (e.g. the Nemotron VL model).

`NEBIUS_TEXT_MODEL` is not needed for the eval. `.env.local` is git-ignored: never commit it.

## 2. Add your photos

Put the photos in `eval/photos/` (flat, no sub-folders). For each bike photo session you need:

- **one whole-bike photo**, drive side (chain side), the whole bike in the frame;
- **optionally up to 6 close-ups** (cassette, crankset, rear derailleur, brakes, hub…).

Tips:

- Accepted formats: `.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`, `.tif`. iPhone HEIC photos must be
  converted to JPEG first (or set _Settings → Camera → Formats → Most Compatible_ before shooting).
- Vary the conditions: garage and outdoors, daylight and lamp, near and far. ~20 cases is the
  target; more is better.
- Use simple file names without spaces, e.g. `bike1-garage.jpg`, `bike1-cassette.jpg`.

## 3. Describe the photos in `eval/labels.json`

Copy the example and edit it:

```bash
cp eval/labels.example.json eval/labels.json
```

The file has a list of **cases**. One case = one whole-bike photo + its close-ups + the truth
(what is really on the bike) **for each part visible in those photos**:

```json
{
  "cases": [
    {
      "id": "bike1-garage",
      "wholeBike": "bike1-garage.jpg",
      "closeUps": ["bike1-cassette.jpg"],
      "truth": {
        "cassette": {
          "brand": "Shimano",
          "model": "105 R7100",
          "modelCode": "CS-R7101",
          "speeds": 12
        },
        "crankset": {
          "brand": "Shimano",
          "model": "105 R7100",
          "modelCode": "FC-R7100",
          "alsoAccept": ["105 12-speed"]
        },
        "saddle": { "brand": "Fizik", "model": null }
      }
    }
  ]
}
```

| Field                     | Required | Meaning                                                                                                                                                                                                           |
| ------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                      | yes      | A short unique name (letters, digits, `-`, `_`).                                                                                                                                                                  |
| `wholeBike`               | yes      | File name of the whole-bike photo in `eval/photos/`.                                                                                                                                                              |
| `closeUps`                | no       | Up to 6 close-up file names.                                                                                                                                                                                      |
| `truth`                   | yes      | One entry per **visible** part. Part names: `wheelset`, `tires`, `cassette`, `chain`, `crankset`, `rearDerailleur`, `frontDerailleur`, `shifters`, `brakes`, `handlebar`, `stem`, `seatpost`, `saddle`, `pedals`. |
| `truth.<part>.brand`      | yes      | Manufacturer, e.g. `Shimano`, `SRAM`, `Continental`.                                                                                                                                                              |
| `truth.<part>.model`      | no       | Model name, e.g. `Ultegra R8100`. Use `null` (or leave it out) if you don't know it: the part then only counts for brand accuracy.                                                                                |
| `truth.<part>.modelCode`  | no       | Code printed or engraved on the part, e.g. `CS-R8100`. If the model reads the same code, it counts as a correct model.                                                                                            |
| `truth.<part>.alsoAccept` | no       | Other model names that should count as correct.                                                                                                                                                                   |
| `truth.<part>.speeds`     | no       | Number of rear speeds (drivetrain parts), e.g. `12`.                                                                                                                                                              |

Only label parts that a person could see in the photos of that case. A part you leave out is not
scored; a visible part you label but the model misses counts as wrong.

Comparison ignores upper/lower case, spaces, accents and punctuation (`CS-R8100` = `cs r8100`),
but otherwise names must match exactly: `Ultegra` does not match `Ultegra R8100`. Use
`alsoAccept` if several names are correct.

## 4. Run it

```bash
npm run eval
```

To compare another model from Token Factory, pass its id (it overrides `NEBIUS_VISION_MODEL`):

```bash
npm run eval -- --model <model-id>
```

Each case takes about as long as one identification in the app (target < 20 s), and every call
uses Token Factory credits. If the settings, `labels.json` or a photo is missing, the script says
what to fix and stops before calling the API.

## 5. Read the results

The script prints a summary and saves a full report in `eval/results/<date-time>/`:

- `report.md`: readable summary, including every mismatch (expected vs predicted).
- `report.json`: everything, including each prediction and the model's evidence, for deeper
  analysis.

What the numbers mean:

- **Brand / Model / Speeds**: share of labelled visible parts where the model got it right, e.g.
  `83% (10/12)`. Model counts only parts whose model (or code) you labelled; speeds only parts
  whose speeds you labelled. `–` means nothing to score.
- **Drivetrain (targets)**: cassette, chain, crankset, derailleurs and shifters. The
  [spec](../docs/SPEC.md) targets apply here: **PASS/FAIL** for ≥ 85 % brand and ≥ 60 % model.
- **All visible slots** and the per-part rows show where the model is weak.
- **Brand accuracy by confidence**: if `high` is not clearly better than `low`, the app can't trust
  the model's confidence to pre-select parts.
- **Cases**: `invalid answer` = the model's JSON was still wrong after one retry; `error` = the
  call failed (key, network, unreadable photo). Both count as all parts missed. `needed a retry`
  shows how often the first answer was malformed.
- **Average latency** and **tokens** help estimate speed and credit cost per identification.

Below target? Try adding close-ups, compare models with `--model`, or edit the prompt in
`src/lib/ai/prompts/identify.ts` (bump `IDENTIFY_PROMPT_VERSION` so reports show which prompt was
used) and run again.
