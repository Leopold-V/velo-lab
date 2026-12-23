# Velo Lab — handoff

> Last updated: **2026-12-19 ~19:45, Paris** (end of day 1). Update this file whenever you stop work.
> Read this first, then `AGENTS.md` (rules) and `docs/SPEC.md` (product + technical spec).

## 1. The project in one paragraph

Velo Lab is the owner's (Léopold, GitHub `Leopold-V`) entry for the **Nebius AI Builder Hackathon**
(Devpost: https://nebiusaibuilderhackathon.devpost.com, rules at `/rules`). **Deadline: 2027-03-11
12:00 PT = 21:00 Paris; target submission 2027-03-10.** It's a "digital garage" for road cyclists:
the rider photographs their bike, a vision-language model on **Nebius Token Factory** identifies the
components, and the rider can simulate swaps (wheels, groupset, tires…) and see weight, price and
compatibility changes, with where to buy. Pitch: _"Snap your bike, then try any upgrade before you
spend a euro."_ Stack: Next.js 16 + TypeScript + Tailwind v4, Vitest, zod, Vercel, Token Factory
(OpenAI-compatible API), Tavily planned for price offers. Target bonus prize: **Best Use of NVIDIA**
(needs Nemotron 3.5 Super VL as the vision model — availability on Token Factory not yet confirmed).

**Status tonight:** the full product loop works end to end in **demo mode**. The owner does **not yet
have access to the Nebius Builder programme, so no free credits and no API key** (applied
2026-12-19, awaiting approval). Identification therefore returns simulated, explicitly labelled
results (see §3); everything that does not need the key is built first, and the real VLM path is
already wired behind env vars.

## 2. Links

| What                                                      | Where                                                                                                                                |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Repo                                                      | https://github.com/Leopold-V/velo-lab (public, MIT)                                                                                  |
| Production                                                | https://velo-lab-zeta.vercel.app (Vercel project `velo-lab`, team `leopolds-projects-12ac9791`; auto-deploys `main`, preview per PR) |
| Design canvas (directions + mobile screens)               | https://claude.ai/artifact/3B8SPyfraVhr7Ljxumwp8E                                                                                    |
| Design system "Velo Lab" (tokens, components, brand book) | https://claude.ai/artifact/SapC51TgnNAjJ94xQ6aM5i                                                                                    |
| Devpost project                                           | draft saved by the owner ("Velo Lab", elevator pitch filled); rest of the form is for submission                                     |

The owner also shared a PDF of the visual directions (direction A mockups: desktop garage+swap,
build sheet, mobile review, mobile garage). **Fidelity to that mockup is a hard requirement** — he
rejected two earlier UI iterations for drifting from it.

## 3. Decisions made (and why)

- **Product:** bike garage + swap simulator (owner's own idea). Road bikes only for the MVP.
  SPEC §4 for goals/non-goals.
- **Bike visual:** the rider's **real photo** with numbered part markers. Generic 2D drawing and
  3D-from-video explicitly rejected by the owner. How a swap shows on the photo (AI image editing,
  or a real photo of a similar model) is an **open question** (SPEC §16).
- **Visual direction A "Minimal workshop"** (owner's choice, Canyon-like): warm light greys, one
  signal orange accent, Archivo / Inter / JetBrains Mono, numbers always monospace with units.
  Tokens in `src/app/globals.css`; rules + anti-"AI slop" checklist in
  `.claude/skills/velo-lab-ui/SKILL.md`. Fonts self-hosted via Fontsource.
- **Light theme by default:** the spec'd theme is the light workshop. `src/app/layout.tsx` sets
  `data-theme="light"`; dark tokens exist but are **opt-in only** — the UI must not follow
  `prefers-color-scheme` (owner flagged dark rendering as off-spec).
- **Desktop garage fits one PC screen, no page scroll** (mockup page 1): header and totals bar
  pinned, stage absorbs the remaining height, swap panel scrolls internally. Mobile stacks and
  scrolls normally. Any new desktop layout must preserve this.
- **French by default:** full UI in French (owner judges cycling gear better in French), FR/EN
  toggle in the header, choice persisted, `html lang` synced, localised number formats
  (`1 900 g`, `8,62 kg`, `1 099 €`). i18n is a typed dictionary, no dependency
  (`src/lib/i18n.tsx`); brand/model names stay as in the catalog. New UI text must ship in both
  languages.
- **No invented numbers:** every weight/price/spec comes from `data/` with a source URL. AI output
  never supplies specs. Unknown/manual parts show `— g` and are excluded from totals.
- **Compatibility is tested code, not AI:** rules in `src/domain/compatibility` (9 rules +
  `checkSwap`, statuses ok/warning/unknown/incompatible); the text model only explains results.
- **Never blocking onboarding:** main drive-side photo + optional targeted close-ups; when a key
  part is uncertain/ambiguous/missing, the review screen asks for a close-up with framing advice,
  but the rider can always ignore it, change the part, or **enter it manually** (catalog search,
  or free-text brand+model shown honestly as manual entry with unknown weight).
- **Markers:** the VLM returns each part's position as `{x, y}` fractions of the photo
  (prompt asks for it, zod-validated); stage keeps the photo's real aspect ratio so fractions stay
  true; markers are **draggable** (pointer + keyboard) on review and garage, corrections persisted
  in the saved garage. Resolution order: manual correction > model position > mockup fallback.
- **Privacy:** EXIF/GPS stripped in the browser (resize + JPEG re-encode via canvas) before
  anything is sent; photos never stored or logged server-side; only the main photo is kept, in
  `localStorage`, on the rider's device; close-ups are session-only. Eval photos/labels are
  git-ignored (repo is public).
- **No accounts** in the MVP; garage in `localStorage` (zod-validated, versioned, soft migration);
  catalog as JSON in `data/`.
- **Demo mode without a key:** with no Nebius credentials configured, `/api/identify` answers
  `demo: true` with simulated identifications (`src/domain/demo-identifications.ts`) and the UI
  labels it as demo — never present simulated results as a real identification. A half-configured
  env also falls back to demo, never to a half-working real call (`src/lib/env.ts`,
  `getVisionEnvOrNull`). Setting the env vars is all it takes to leave demo mode.
- **Swap cost:** list price (`msrpEur`) for now, labelled as such; later best current offer via
  Tavily with list-price fallback, always labelled with retailer + date (SPEC §10).

## 4. What's built

Merged on `main` (owner squash-merges every PR):

| PR      | What                                                                                                                                                                                                                                                                                                                                                                                           |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| initial | Next.js 16 + TS + Tailwind, ESLint + Prettier, Vitest, CI (lint, typecheck, format, test, build), Dependabot, MIT license, README, env validation (`src/lib/env.ts`), Token Factory client (`src/lib/ai/client.ts`)                                                                                                                                                                            |
| #6      | `docs/SPEC.md`, `AGENTS.md` rules, `CLAUDE.md`, PR template                                                                                                                                                                                                                                                                                                                                    |
| #7      | Node pinned to 22.x (Vercel = CI)                                                                                                                                                                                                                                                                                                                                                              |
| #8      | Design tokens, fonts, `velo-lab-ui` skill, spec v0.2 (real photo)                                                                                                                                                                                                                                                                                                                              |
| #9      | Identification: `src/domain/identification.ts`, `src/lib/ai/identify.ts` (+ prompt), eval scoring `src/domain/eval/`, `npm run eval` (`scripts/eval-identification.ts`, guide in `eval/README.md`)                                                                                                                                                                                             |
| #10     | Domain: `src/domain/schemas/` (Slot, Component with slot-specific specs, PriceOffer, Bike, FrameConstraints, standards), `src/domain/compatibility/` (9 rules + `checkSwap`), `src/domain/totals.ts`, `src/domain/bike-parts.ts`                                                                                                                                                               |
| #11     | Identification uses the shared Slot schema; swap-cost decision in SPEC §10                                                                                                                                                                                                                                                                                                                     |
| #12     | This handoff (first version)                                                                                                                                                                                                                                                                                                                                                                   |
| #13     | Parts catalog v1: **107 parts** in `data/catalog/*.json` (Shimano/SRAM drivetrains, wheels, tires, cockpit), loader + CI data checks; conventions in `data/README.md` (tires/pedals are pairs, claimed weights, euro RRP, source + note per entry)                                                                                                                                             |
| #14     | Garage view: stage with part markers, part list, totals bar, swap simulator                                                                                                                                                                                                                                                                                                                    |
| #16     | Garage realigned on mockup direction A (light theme, one-screen desktop), VLM→catalog matching (`src/domain/matching.ts`: normalised names/codes/aliases, match/ambiguous/none), review screen "We found N parts"                                                                                                                                                                              |
| #17     | Onboarding: multi-photo upload (main + close-ups, EXIF strip/resize in browser), `/api/identify` (zod in/out, rate limit, explicit demo mode, real VLM call when key present), targeted close-up requests, manual part entry, model-located draggable markers, saved garage (`localStorage`), i18n FR default + FR/EN toggle, error boundary. Includes the storage-snapshot crash fix (see §8) |
| #18     | `/catalog` (107 parts, category/slot/brand filters, normalised search, sorting, fit badge vs saved or demo bike, source links), `/compare` (2–3 same-slot parts, shareable `?ids=` URL, weight/price/€-per-gram/specs/fit), real shared nav Garage/Catalogue/Comparer                                                                                                                          |

Merged later on day 1:

| PR  | What                                                                                                                                                                                                                                                                                                                                                                |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #19 | Sourced euro RRP prices: `msrpEur` on **105/107** parts (+ the 2 SRAM HRD systems added later have no euro price). Only the two Deda cockpit parts stay unpriced (no verifiable euro RRP).                                                                                                                                                                          |
| #20 | Shimano HG L2 freehub fix: cassettes gain `alsoFits`; 12s Shimano road cassettes fit HG road and HG L2 bodies, 11s don't fit HG L2; regression tests on the real catalog (`src/lib/catalog-freehub.test.ts`).                                                                                                                                                       |
| #21 | Integrated shift-brake systems: `shifters.specs.integratedBrakes`; brakes slot resolves to `"included"` (not double-counted, not unidentified; brake rules use the system); SRAM Force E1 HRD (720 g) and Rival E1 HRD (746 g) from SRAM's weight sheet.                                                                                                            |
| #22 | Deterministic swap explanations (`src/domain/explanations.ts`, `src/lib/explanation-text.ts`, `src/components/swap-explanation.tsx`): every compatibility code → a short FR/EN mechanic-style sentence, extra parts "À prévoir en plus", unknowns explained by cause; typecheck fails if a new code has no sentence. Future `/api/explain` may only rephrase these. |
| #23 | `fix/mobile-overflow`: no horizontal overflow at 375 px (header nav on a 2nd row on phones, grid `minmax(0,1fr)`, stage width cap, totals never wrap); default demo bike uses the Force HRD system.                                                                                                                                                                 |

So add bike → review → garage → swap, plus catalog and compare, all work end to end in demo mode.
Day 1 delivered most of SPEC weeks 2–6; only the real VLM identification (and everything that
depends on it: eval, marker-position accuracy, `/api/explain`) is missing, pending the Nebius key.
363 tests green at last check.

## 5. Open questions and modelling debt

- ~~Combined shifter + brake units~~ — done (#21, owner's decision): system in `shifters` with
  `integratedBrakes`, brakes "included". SRAM Red E1 system still missing (no trustworthy weight).
- ~~Shimano HG L2 freehub~~ — done (#20).
- **Rotors on the bike (owner's choice, 2026-12-19):** `Bike.rotorMount` (Center Lock / 6-bolt),
  read from the photo by the VLM (`rotorMount` in the identify response), confirmed on the review
  screen, shown as a garage chip; the rotor-mount rule uses it before the brakes' specified rotors.
  Demo bike: Center Lock. Editable from the garage too (rotor chip is a select, saved with the bike).
- **Catalog gaps that weaken explanations:** several Shimano brakes have no `rotorMount` and several
  wheels no `recommendedTireWidthMm`, so swaps often say "le catalogue ne précise pas…". Fill them
  from the cited sources (never guess) to unlock the full "cassette et disques se remontent" line.
- **UI follow-ups found in review:** (done in `fix/ui-review-followups`: readable spec labels on /compare, neutral "Non vérifié" badge for parts without rules); desktop swap CTA "Aperçu sur mon vélo" wraps to
  two lines (fixed with the mobile sheet: primary button 1.3× wider, no wrap); (mobile bottom sheet done in `feat/mobile-swap-sheet`); the home stage without a photo still shows the placeholder drawing.
- **Copy:** the UI uses "vous" everywhere (#22 kept it); switching to "tu" would be a full pass.
- **Swap visualisation on the photo** (SPEC §16): can an image-editing model show a swap (e.g.
  deeper carbon wheels) convincingly on the rider's real photo? Fallback: real photos of a similar
  stock model. Unexplored.
- **VLM marker-position accuracy:** positions are requested and draggable, but precision is
  unvalidated until the real model runs; same for identification/matching quality overall.
- **Catalog caveats to spot-check:** SRAM `msrpEur` are retailer-printed RRPs (SRAM shows USD
  only); Shimano disc caliper pairs = single caliper ×2; crank weights are 170 mm (only length
  Shimano weighs); `rotorMount` omitted where Shimano's page never says "Center Lock"; 105/Ultegra
  12s cassettes use current codes CS-R7101/CS-R8101 (photos may show R7100/R8100 — matching has
  aliases); price notes record retailer divergences (bike-discount kept as the coherent source)
  and a few judgement calls (RED cassette silver finish, Hunt EUR list via press, Ritchey Streem
  launch MSRP, Time XPRO 10 standard Q-factor).
- **Frame weight** (SPEC §16): estimated from the model or always entered by the user? Undecided;
  frame constraints are currently left empty rather than guessed from the photo.

## 6. Waiting on the owner

- **Merge the open PR** (mobile overflow + this handoff) when CI is green.
- **Nebius Builder access/credits:** applied 2026-12-19, **not yet granted** — no credits, no API
  key. As soon as access lands: create a Token Factory API key, check that **Nemotron 3.5 Super
  VL** is in the model list, put `NEBIUS_API_KEY`, `NEBIUS_VISION_MODEL`, `NEBIUS_TEXT_MODEL` in
  `.env.local` (local) and in Vercel → Settings → Environment Variables. **Never paste the key in
  a chat.** Setting the env vars is all it takes to leave demo mode; no code change needed.
- **Eval photos:** ~20 photos of his bike (whole drive side + close-ups) and their true models in
  `eval/labels.json` (format: `eval/labels.example.json`); can be prepared now, `npm run eval`
  (guide: `eval/README.md`) runs once the key exists. HEIC must be converted to JPEG first if the
  browser/toolchain cannot decode it.
- **His bike's components:** his bike is **SRAM AXS** (standard, likely already in the catalog);
  exact models still wanted for catalog priority, demo realism and eval ground truth, plus
  **validation of marker positions** on a real photo of his bike.
- **GitHub settings** (Settings → General → Pull Requests): turn on "Automatically delete head
  branches"; keep only "Allow squash merging". Optional: Advanced Security → secret scanning +
  push protection, CodeQL default setup. Stale merged branches can be deleted once confirmed.
- Dependabot PRs #1/#2 (GitHub Actions v4 → v7) were closed unmerged; fine — Dependabot will
  propose them again. If re-proposed, comment `@dependabot rebase` (the owner must post it: bot
  commands from Claude's GitHub account are neutralised).

### First real identification runs (2026-12-23)

- The key works on Production and Preview; `NEBIUS_VISION_MODEL` is `nvidia/Nemotron-3.5-Super-VL` and
  was set for Production only when last checked (without it, previews run in demo mode).
- Owner's bike: Canyon Ultimate CF SL, **SRAM Rival eTap AXS (D1)**, **Elite Marvel 50** (generation to
  confirm), Schwalbe One. His photos stay out of the repo.
- What we learned: the full view alone is too coarse for small text; crops of the original (#33) read
  the tire every time. Unmarked groupset parts stay null or change from run to run. Asking for a
  "best guess" gives confident wrong Shimano parts: don't bring that back. Rims with dark-on-dark
  logos were never read. DeepSeek V4.1 Flash read text but guessed wrong brands with high confidence.
- The rotor mount was pre-filled as 6-bolt, while Marvel hubs are Center Lock: don't trust it blindly.
- `test/identify-variants` and `test/identify-detail-crops` are throwaway branches: never merge them.
- **Closed questions beat open ones.** "SRAM or Shimano?" on the drivetrain crop alone, reasoning on:
  right 4 times out of 4 on the owner's bike. With three photos or without reasoning: often wrong.
  Not yet tried on a Shimano bike. The main identification still takes 30 to 60 s; without reasoning
  it takes 8 to 10 s but no longer recognises the frame.
- **Bike first, then parts** (owner's decision): `data/bikes` holds factory parts lists,
  `src/domain/bike-matching` picks the versions from the frame text plus the parts read, the review
  screen asks "C'est votre vélo ?" (`bike-picker.tsx`). Only the Canyon Ultimate CF SL is covered (7
  versions, source 99spokes). Next: more models; weights for DT Swiss Performance LN / P 1800,
  Schwalbe One TLE, Rival power-meter crankset, which show "— g" today.

## 7. Next steps (revised: no-key work first, then key work)

Original SPEC §14 plan (weeks 1–12, Dec 19–Mar 10) is well ahead of schedule on product surface;
the critical path is now the Nebius key and everything it unlocks.

| When           | Milestone                                                                                                                                                                                                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Now (no key)   | Merge #19; settle §5 modelling questions (combined shifters/brakes, HG L2); spot-check catalog prices/weights; polish + mobile QA on real devices; README with screenshots and architecture; prepare eval photos/labels                                                        |
| Next (no key)  | Price offers via Tavily (`scripts/refresh-prices.ts` → `data/prices.json`), "Where to buy", best-offer swap cost with list-price fallback (SPEC §10); deterministic swap explanations from `checkSwap` results so the panel reads well even before the text model exists       |
| As soon as key | Confirm Nemotron 3.5 Super VL availability (fallback VLM via env var if absent, lose NVIDIA bonus only), set env vars local + Vercel, first real run through `/api/identify` on the owner's bike photos, validate marker positions and close-up loop with real identifications |
| After real VLM | `npm run eval` on ~20 labelled photos (targets: ≥85% brand, ≥60% model on visible drivetrain), tune prompt/matching/close-up triggers from results; `/api/explain` (text model explains `checkSwap`, no new numbers); explore swap visualisation on the photo (SPEC §16)       |
| Feb 22–28      | Polish, mobile QA, real-rider tests, maybe Playwright smoke test                                                                                                                                                                                                               |
| Mar 1–7        | Eval results in README, demo video < 3 min (narrate how Nebius is used)                                                                                                                                                                                                        |
| Mar 8–10       | Submit (public repo + license, demo URL, description, YouTube video, feedback answers); deadline Mar 11 21:00 Paris                                                                                                                                                            |

UI work: follow `.claude/skills/velo-lab-ui/SKILL.md` and the mockup PDF (direction A, light theme,
one-screen desktop, French first). If a change conflicts with `docs/SPEC.md`, update the spec in
the same PR or ask first.

## 8. How we work (and gotchas)

- Never push to `main`; it's protected (PR + green `check` required). Branch → PR → **owner
  squash-merges**. Conventional Commits. Fill in the PR template.
- **Always start from a clean branch off up-to-date `main`.** Because the owner squash-merges,
  reusing or stacking on an already-merged branch replays its commits and conflicts (this bit us:
  #14 merged early, follow-up fixes on the same branch became conflicted PR #15, replaced by clean
  PR #16). One fresh branch per PR, branched after the previous merge lands; if work was built on
  a stale branch, snapshot the final file contents onto a new branch from current `main`.
- **Muse snapshot pushes:** Muse pushes via its GitHub connector as a snapshot commit of
  selected files onto a fresh branch from `main` (no local git history, no deletions, UTF-8 only),
  then opens the PR; the owner approves each write and squash-merges. The GitHub app must be
  **installed** on the repo (not merely authorised) or branch creation fails with 403.
- `npm run check` before every commit (lint + typecheck + format + tests); `npm run build` too for
  config/route changes. `npm run format` auto-formats (Prettier, markdown included).
- **`useSyncExternalStore` needs a cached snapshot:** `getSnapshot` must return a stable identity,
  so `src/lib/storage.ts` caches parsed garage/pending identification by raw stored string —
  returning a freshly parsed object each call re-renders forever and crashes the page (the
  "This page couldn't load" bug after Identify). Keep that pattern for any new external-store
  reads (storage, locale).
- Architecture boundaries (AGENTS.md): `src/domain/` pure (no I/O, React, fetch, `process.env`),
  unit-tested; `src/lib/` infrastructure; only `src/lib/env.ts` reads `process.env`; never import
  `src/lib/ai` or `src/lib/env` from a client component; validate every boundary with zod; never
  commit `.env*` (except `.env.example`); never store or log photo content.
- Next.js 16 differs from older versions: read `node_modules/next/dist/docs/` before using an API
  (see `AGENTS.md`); heed deprecation notices.
- From a Claude cloud session: `gh` GraphQL is blocked → use REST
  (`gh api repos/Leopold-V/velo-lab/pulls -f ...`); push with `git -c push.negotiate=true push`
  (a "push negotiation failed" warning is harmless); Google Fonts and most websites are
  unreachable from the shell (that's why fonts are self-hosted); bot commands posted by Claude are
  neutralised.
- Parallel agents: automatic worktree isolation was refused in this environment; create worktrees
  manually (`git worktree add /home/claude/wt-<name> -b <branch> <base>` + `npm ci`) and give each
  agent its own folder and files. Research agents each filling different `data/` files merge
  cleanly.
- **Owner preferences:** strict fidelity to the mockup PDF; desktop layout fits one PC screen;
  light theme; French UI; high design quality (cyclists care about aesthetics, no "AI slop");
  real bike photos; concise explanations; decisions surfaced to him rather than made silently;
  never-blocking flows with manual fallback.
