# Velo Lab — handoff

> Last updated: **2026-12-19 ~17:00 Paris** (end of day 1). Update this file whenever you stop work.
> Read this first, then `AGENTS.md` (rules) and `docs/SPEC.md` (product + technical spec).

## 1. The project in one paragraph

Velo Lab is the owner's (Léopold, GitHub `Leopold-V`) entry for the **Nebius AI Builder Hackathon**
(Devpost: https://nebiusaibuilderhackathon.devpost.com, rules at `/rules`). **Deadline: 2027-03-11
12:00 PT = 21:00 Paris; target submission 2027-03-10.** It's a "digital garage" for road cyclists:
the rider photographs their bike, a vision-language model on **Nebius Token Factory** identifies the
components, and the rider can simulate swaps (wheels, groupset, tires…) and see weight, price and
compatibility changes, with where to buy. Pitch: _"Snap your bike, then try any upgrade before you
spend a euro."_ Stack: Next.js 16 + TypeScript + Tailwind v4, Vitest, zod, Vercel, Token Factory
(OpenAI-compatible API), Tavily for prices (week 9). Target bonus prize: **Best Use of NVIDIA**
(needs Nemotron 3.5 Super VL as the vision model — not yet confirmed available on Token Factory).

## 2. Links

| What                                                      | Where                                                                                                                                |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Repo                                                      | https://github.com/Leopold-V/velo-lab (public, MIT)                                                                                  |
| Production                                                | https://velo-lab-zeta.vercel.app (Vercel project `velo-lab`, team `leopolds-projects-12ac9791`; auto-deploys `main`, preview per PR) |
| Design canvas (directions + mobile screens)               | https://claude.ai/artifact/3B8SPyfraVhr7Ljxumwp8E                                                                                    |
| Design system "Velo Lab" (tokens, components, brand book) | https://claude.ai/artifact/SapC51TgnNAjJ94xQ6aM5i                                                                                    |
| Devpost project                                           | draft saved by the owner ("Velo Lab", elevator pitch filled); rest of the form is for submission                                     |

## 3. Decisions made (and why)

- **Product:** bike garage + swap simulator (owner's own idea, chosen over social-impact ideas). Road
  bikes only for the MVP. See SPEC §4 for goals/non-goals.
- **Bike visual:** the rider's **real photo** with numbered part markers. The owner explicitly
  rejected a generic 2D drawing and 3D-from-video. How a swap shows on the photo (AI image editing,
  or a real photo of a similar model) is an **open question** (SPEC §16) to explore later.
- **Visual direction A "Minimal workshop"** (owner's choice, Canyon-like): warm light greys, one signal
  orange accent, Archivo / Inter / JetBrains Mono, numbers always monospace with units. Tokens live in
  `src/app/globals.css`; rules + anti-"AI slop" checklist in `.claude/skills/velo-lab-ui/SKILL.md`.
  Fonts self-hosted via Fontsource.
- **No invented numbers:** every weight/price comes from `data/` with a source URL. Compatibility is
  decided by tested code (`src/domain/compatibility`), the AI only identifies and explains.
- **Swap cost:** list price (`msrpEur`) for now; from week 9 best current offer via Tavily with
  list-price fallback, always labelled (SPEC §10).
- **Privacy:** EXIF/GPS stripped before upload; photos never stored server-side; the garage photo stays
  in the browser. Eval photos/labels are git-ignored (repo is public).
- **No accounts** in the MVP; garage in `localStorage`; catalog as JSON in `data/`.

## 4. What's built (merged on `main`)

| PR      | What                                                                                                                                                                                                                                                                             |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| initial | Next.js 16 + TS + Tailwind, ESLint + Prettier, Vitest, CI (`.github/workflows/ci.yml`: lint, typecheck, format, test, build), Dependabot, MIT license, README, env validation (`src/lib/env.ts`), Token Factory client (`src/lib/ai/client.ts`)                                  |
| #6      | `docs/SPEC.md`, `AGENTS.md` rules, `CLAUDE.md`, PR template                                                                                                                                                                                                                      |
| #7      | Node pinned to 22.x (Vercel = CI)                                                                                                                                                                                                                                                |
| #8      | Design tokens, fonts, `velo-lab-ui` skill, spec v0.2 (real photo)                                                                                                                                                                                                                |
| #9      | Identification: `src/domain/identification.ts`, `src/lib/ai/identify.ts` (+ prompt in `src/lib/ai/prompts/identify.ts`), eval scoring `src/domain/eval/`, `npm run eval` (`scripts/eval-identification.ts`, guide in `eval/README.md`)                                           |
| #10     | Domain: `src/domain/schemas/` (Slot, Component with slot-specific specs, PriceOffer, Bike, FrameConstraints, standards enums), `src/domain/compatibility/` (9 rules + `checkSwap`, statuses ok/warning/unknown/incompatible), `src/domain/totals.ts`, `src/domain/bike-parts.ts` |
| #11     | Identification uses the shared Slot schema; swap-cost decision in SPEC §10                                                                                                                                                                                                       |

UI: only a placeholder home page using the tokens. No real screens yet.

## 5. In progress right now

**Parts catalog v1** — branch `feat/catalog-v1` (pushed, no PR yet):

- Done on the branch: `data/README.md` (conventions: an entry = what the slot holds, **tires and
  pedals are pairs**, claimed weights only, euro RRP only, every source has a `note`), empty
  `data/catalog/{drivetrain-shimano,drivetrain-sram,wheels,tires,cockpit}.json`, loader
  `src/lib/catalog.ts`, CI data checks `src/lib/catalog.test.ts` (schema, slot↔file, id prefix,
  plausible weight ranges per slot, https sources with notes, price backed by a source).
- Four research agents were filling the JSON files in parallel, each on its own branch based on
  `feat/catalog-v1`, pushed to origin when done:
  `catalog/shimano`, `catalog/sram`, `catalog/wheels`, `catalog/tires-cockpit`.
- **Next agent, do this:**
  1. `git fetch origin` and check which `catalog/*` branches exist and are pushed.
  2. Merge each into `feat/catalog-v1` (they touch different files, so no conflicts expected).
  3. Run `npm run check` — the catalog test validates every entry. Fix or drop bad entries (never
     guess a number).
  4. Review consistency: freehub/cassette mounts (see open question below), `shiftingSystem` values,
     ids. Spot-check ~10 entries by opening their source URLs.
  5. Open one PR "feat(catalog): parts catalog v1" with a table of entries and a list of uncertain
     items for the owner to spot-check. Missing branches → re-run that category's research.
- **Agent results so far:**
  - `catalog/sram` ✅ pushed: 17 entries (Red / Force / Rival **E1**: rear + front derailleurs,
    48/35 172.5 mm cranksets, chains, cassettes 10-28/10-30/10-36, all `sram-xdr`, RD `maxCog` 36).
    Notes from the agent: most weights come from SRAM's E1 spec sheet hosted on slowtwitch.com or
    retailers quoting the claimed weight (sram.com shows few weights); **`msrpEur` values are
    retailer-printed RRPs** (bike-discount.de, rosebikes.com), not SRAM's own (SRAM shows USD only)
    — this deviates from `data/README.md` ("official euro RRP"): the owner must decide keep vs remove.
    Red 10-33 cassette left out (no claimed weight). Red chain 249 g (SRAM) vs 236 g (other retailers).
  - `catalog/shimano` ✅ pushed: 43 entries, **all weights from Shimano's own spec tables
    (productinfo.shimano.com, read in the cloud browser), no `msrpEur`** (Shimano EU shows no RRP).
    Dura-Ace R9200/9250, Ultegra R8100/8150, 105 R7100/7150/7120 (12s) and 105 R7000 / Ultegra R8000
    (11s, rim). Owner should check: disc caliper pairs = single caliper ×2 (agent's doubling); rim
    lever pairs = left + right summed; crank weights are 170 mm (only length weighed by Shimano);
    `rotorMount` omitted (page never says "Center Lock"); FC-R8000 and BR-R8000 left out (no longer
    in Shimano's tables); 105/Ultegra 12s cassettes listed under their current codes CS-R7101/CS-R8101
    (photos may show R7100/R8100 — add aliases for matching); 105 11-36 is CS-HG710-12.
  - `catalog/wheels`, `catalog/tires-cockpit`: were still running at handoff time — check whether
    their branches were pushed.
- **Open modelling question — combined shifter + brake units:** SRAM (and Shimano hydraulic) sell
  and weigh the lever + caliper as one "shift-brake system" per side; no separate weights exist, but
  our schema has separate `shifters` and `brakes` slots. Options: (a) put the combined system in
  `shifters` and mark `brakes` as included/absent for that bike, (b) add a combined slot. Decide,
  then update schema, totals, SPEC §7 and `data/README.md`. SRAM combined pairs found: Force E1
  720 g, Rival E1 746 g (spec sheet); Red E1 pair unclear (1378 g on sram.com looks wrong).
- **Freehub finding (Shimano agent, from Shimano's pages):** 105/Ultegra/Dura-Ace 12s road cassettes
  are "compatible with new 12-speed and road 11-speed FREEHUB body" → modelled with mount
  `"shimano-hg-11"`. Shimano's freehub guide says an **HG L2 freehub body accepts Dura-Ace 12s
  cassettes only**. To do: document in SPEC §7/§9 that `"shimano-hg-l2-12"` means a wheel with an L2
  body (accepts DA 12s only) and consider modelling it as such (e.g. a cassette lists the mounts it
  fits, or DA 12s cassettes carry both mounts); until then an L2 wheel with a non-DA cassette should
  yield "unknown", not "ok".
- Priority for the catalog: the **owner's own bike parts** (ask him — not provided yet) so the demo and
  the eval work end to end.

## 6. Waiting on the owner

- **Nebius Builder credits:** applied 2026-12-19 (approval up to 2 business days). Then: create a
  Token Factory API key, check that **Nemotron 3.5 Super VL** is in the model list, put
  `NEBIUS_API_KEY`, `NEBIUS_VISION_MODEL`, `NEBIUS_TEXT_MODEL` in `.env.local` (local) and in Vercel
  → Settings → Environment Variables. **Never paste the key in a chat.**
- **Eval photos:** ~20 photos of his bike (whole drive side + close-ups) and their true models in
  `eval/labels.json` (format: `eval/labels.example.json`), then `npm run eval` (guide: `eval/README.md`).
  iPhone HEIC must be converted to JPEG first.
- **His bike's components** (for the catalog).
- **GitHub settings** (Settings → General → Pull Requests): turn on "Automatically delete head
  branches"; keep only "Allow squash merging". Optional: Advanced Security → secret scanning + push
  protection, CodeQL default setup.
- **Stale branches to delete** (already merged): `feat/domain-model`, `feat/identification-eval`,
  `chore/identification-shared-slot`, `dependabot/npm_and_yarn/minor-and-patch-71610b7d91`.
- Dependabot PRs #1/#2 (GitHub Actions v4 → v7) were closed unmerged; fine — Dependabot will propose
  them again. If re-proposed, comment `@dependabot rebase` (the owner must post it: bot commands
  from Claude's GitHub account are neutralised).

## 7. Next steps (plan from SPEC §14)

| Week | Dates        | Milestone                                                                                                                                                                   |
| ---- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Dec 19–27    | ✅ repo/CI/spec/design · ⏳ credits · ⏳ VLM test on ~20 photos                                                                                                             |
| 2    | Dec 28–Jan 3 | ⏳ catalog v1 (in progress) · catalog matching (`src/domain/matching`: VLM output → catalog id)                                                                             |
| 3–4  | Jan 4–17     | Photo onboarding: upload, EXIF strip + resize in browser (also converts HEIC), `/api/identify` route (rate-limited), review screen ("We found N parts" — see mobile mockup) |
| 5–6  | Jan 18–31    | Garage view: photo stage + markers, part list, totals bar, `localStorage`                                                                                                   |
| 7–8  | Feb 1–14     | Swap panel/sheet + `checkSwap` + `/api/explain` (text model explains, no new numbers)                                                                                       |
| 9    | Feb 15–21    | Prices via Tavily (`scripts/refresh-prices.ts` → `data/prices.json`), "Where to buy", best-offer swap cost                                                                  |
| 10   | Feb 22–28    | Polish, mobile QA, real-rider tests, maybe Playwright smoke test                                                                                                            |
| 11   | Mar 1–7      | Eval results in README, demo video < 3 min (narrate how Nebius is used)                                                                                                     |
| 12   | Mar 8–10     | Submit (public repo + license, demo URL, description, YouTube video, feedback answers)                                                                                      |

UI work: follow `.claude/skills/velo-lab-ui/SKILL.md` and the mobile mockups on the design canvas
(MobileReview, MobileGarage, MobileSwap).

## 8. How we work (and gotchas)

- Never push to `main`; it's protected (PR + green `check` required). Branch → PR → owner
  squash-merges. Conventional Commits. Fill in the PR template.
- `npm run check` before every commit; `npm run build` too for config changes.
- Next.js 16: read `node_modules/next/dist/docs/` before using an API (see `AGENTS.md`).
- From a Claude cloud session: `gh` GraphQL is blocked → use REST (`gh api repos/Leopold-V/velo-lab/pulls -f ...`);
  push with `git -c push.negotiate=true push` (a "push negotiation failed" warning is harmless);
  Google Fonts and most websites are unreachable from the shell (that's why fonts are self-hosted);
  bot commands posted by Claude are neutralised.
- Parallel agents: automatic worktree isolation was refused in this environment; create worktrees
  manually (`git worktree add /home/claude/wt-<name> -b <branch> <base>` + `npm ci`) and give each
  agent its own folder and files.
- Owner preferences: wants high design quality (cyclists care about aesthetics, no "AI slop"), real
  bike photos, concise explanations, decisions surfaced to him rather than made silently.
