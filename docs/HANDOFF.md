# Velo Lab — handoff

> Last updated: **2026-12-19 evening, Paris** (end of day 1). Update this file whenever you stop work.
> Read this first, then `AGENTS.md` (rules) and `docs/SPEC.md` (product + technical spec).

## 1. The project in one paragraph

Velo Lab is the owner's (Léopold, GitHub `Leopold-V`) entry for the **Nebius AI Builder Hackathon**
(Devpost: https://nebiusaibuilderhackathon.devpost.com, rules at `/rules`). **Deadline: 2027-03-11
12:00 PT = 21:00 Paris; target submission 2027-03-10.** It's a "digital garage" for road cyclists:
the rider photographs their bike, a vision-language model on **Nebius Token Factory** identifies the
components, and the rider can simulate swaps (wheels, groupset, tires…) and see weight, price and
compatibility changes, with where to buy. Pitch: _"Snap your bike, then try any upgrade before you
spend a euro."_ Stack: Next.js 16 + TypeScript + Tailwind v4, Vitest, zod, Vercel, Token Factory
(OpenAI-compatible API), Tavily for prices. Target bonus prize: **Best Use of NVIDIA**
(needs Nemotron 3.5 Super VL as the vision model — not yet confirmed available on Token Factory).
**Status tonight: no Nebius Builder access, credits or API key yet** (application sent, awaiting
approval), so identification runs in an explicit, labelled **demo mode** (see §3/§5); everything
that does not need the key is being built first.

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
  Fonts self-hosted via Fontsource. Garage aligned on the owner's mockup (direction A, light theme,
  full-screen desktop layout) in #16.
- **No invented numbers:** every weight/price comes from `data/` with a source URL. Compatibility is
  decided by tested code (`src/domain/compatibility`), the AI only identifies and explains.
- **Swap cost:** list price (`msrpEur`) for now; then best current offer via Tavily with
  list-price fallback, always labelled (SPEC §10).
- **Privacy:** EXIF/GPS stripped before upload; photos never stored server-side; the garage photo stays
  in the browser. Eval photos/labels are git-ignored (repo is public).
- **No accounts** in the MVP; garage in `localStorage`; catalog as JSON in `data/`.
- **Demo mode without a key (#17):** with no Nebius credentials configured, `/api/identify` answers
  `demo: true` with simulated identifications (`src/domain/demo-identifications.ts`) and the UI labels
  it as demo — never present simulated results as a real identification. A half-configured env also
  falls back to demo, never to a half-working real call (`src/lib/env.ts`). Once the key + model env
  vars are set, the same route calls the real VLM.
- **Onboarding (#17):** multi-photo upload (whole bike + targeted close-ups, never blocking), manual
  part entry as an always-available fallback, model-placed markers the rider can drag to correct,
  review screen before saving the garage. **French UI by default**, FR/EN toggle (`src/lib/i18n.tsx`).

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
| #12     | This handoff                                                                                                                                                                                                                                                                     |
| #13     | Parts catalog v1: **107 parts** in `data/catalog/*.json` (Shimano/SRAM drivetrains, wheels, tires, cockpit), loader + CI data checks (schema, plausible weights, sourced prices); conventions in `data/README.md` (tires/pedals are pairs, claimed weights, euro RRP)            |
| #14     | Garage view: photo stage with part markers, part list, totals bar, swap simulator                                                                                                                                                                                                |
| #16     | Garage aligned on mockup direction A (light theme, full-screen), VLM→catalog matching (`src/domain/matching.ts`), review screen                                                                                                                                                  |
| #17     | Onboarding: multi-photo upload (EXIF strip/resize in browser), `/api/identify` with explicit demo mode when no key, targeted close-ups, manual part entry, draggable markers, saved garage (`localStorage`), i18n FR by default with FR/EN toggle                                |

So the full loop (add bike → review → garage → swap) already works end to end in demo mode;
only the real VLM identification is missing, pending the Nebius key.

## 5. In progress right now

- **`/catalog` and `/compare` pages + real navigation** — branch `feat/catalog-compare`, being built
  now, not yet merged. This is the current workstream; it needs no Nebius key.
- **Blocked on the key:** real VLM identification and the eval run. The code paths exist (#9, #17)
  but have never run against Token Factory; marker positions and matching quality are so far only
  validated on demo data.
- **Open modelling questions carried over from the catalog** (decide before they bite in compare/swap):
  combined shifter + brake units (SRAM/Shimano hydraulic sell lever + caliper as one weighed system,
  schema has separate `shifters`/`brakes` slots); Shimano HG L2 freehub (accepts Dura-Ace 12s
  cassettes only — an L2 wheel with a non-DA cassette should yield "unknown", not "ok"; document in
  SPEC §7/§9). Catalog caveats to spot-check: SRAM `msrpEur` are retailer-printed RRPs (SRAM shows
  USD only); Shimano entries have no `msrpEur`, disc caliper pairs = single ×2, crank weights are
  170 mm; add CS-R7100/CS-R8100 aliases for the current CS-R7101/CS-R8101 codes.

## 6. Waiting on the owner

- **Nebius Builder credits/access:** applied 2026-12-19, **not yet granted** (approval up to
  2 business days) — no credits, no API key. As soon as access lands: create a Token Factory API
  key, check that **Nemotron 3.5 Super VL** is in the model list, put `NEBIUS_API_KEY`,
  `NEBIUS_VISION_MODEL`, `NEBIUS_TEXT_MODEL` in `.env.local` (local) and in Vercel → Settings →
  Environment Variables. **Never paste the key in a chat.** Setting the env vars is all it takes to
  leave demo mode.
- **Eval photos:** ~20 photos of his bike (whole drive side + close-ups) and their true models in
  `eval/labels.json` (format: `eval/labels.example.json`); can be prepared now, `npm run eval`
  (guide: `eval/README.md`) runs once the key exists. iPhone HEIC must be converted to JPEG first.
- **His bike's components** (catalog priority + demo/eval realism) and **validation of marker
  positions** on a real photo of his bike (demo/manual positions are unvalidated so far).
- **GitHub settings** (Settings → General → Pull Requests): turn on "Automatically delete head
  branches"; keep only "Allow squash merging". Optional: Advanced Security → secret scanning + push
  protection, CodeQL default setup.
- **Stale branches to delete** (already merged): `feat/domain-model`, `feat/identification-eval`,
  `chore/identification-shared-slot`, `dependabot/npm_and_yarn/minor-and-patch-71610b7d91`, plus the
  merged catalog/garage/onboarding branches once confirmed.
- Dependabot PRs #1/#2 (GitHub Actions v4 → v7) were closed unmerged; fine — Dependabot will propose
  them again. If re-proposed, comment `@dependabot rebase` (the owner must post it: bot commands
  from Claude's GitHub account are neutralised).

## 7. Next steps (revised: no-key work first, SPEC §14 plan pulled forward)

Day 1 already delivered most of weeks 2–6 of the original plan (catalog, matching, onboarding,
review, garage) in demo mode. Revised order:

| When           | Milestone                                                                                                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Now (no key)   | ⏳ `/catalog` + `/compare` pages and real navigation (`feat/catalog-compare`)                                                                                                                                      |
| Next (no key)  | Prices via Tavily (`scripts/refresh-prices.ts` → `data/prices.json`), "Where to buy", best-offer swap cost with list-price fallback; validate marker positions on a real photo; settle the §5 modelling questions  |
| As soon as key | Confirm Nemotron 3.5 Super VL availability, set env vars (local + Vercel), first real VLM run through `/api/identify`, then eval on ~20 labelled photos (`npm run eval`) and tune prompt/matching from the results |
| After real VLM | Swap explanations via `/api/explain` (text model explains `checkSwap` results, no new numbers); re-check review/garage UX with real identifications                                                                |
| Feb 22–28      | Polish, mobile QA, real-rider tests, maybe Playwright smoke test                                                                                                                                                   |
| Mar 1–7        | Eval results in README, demo video < 3 min (narrate how Nebius is used)                                                                                                                                            |
| Mar 8–10       | Submit (public repo + license, demo URL, description, YouTube video, feedback answers)                                                                                                                             |

UI work: follow `.claude/skills/velo-lab-ui/SKILL.md` and the mockups (direction A, light theme,
full-screen desktop; mobile screens on the design canvas).

## 8. How we work (and gotchas)

- Never push to `main`; it's protected (PR + green `check` required). Branch → PR → owner
  squash-merges. Conventional Commits. Fill in the PR template.
- **Always start from a clean branch off up-to-date `main`** (snapshot the work onto it if needed):
  because the owner squash-merges, reusing or stacking on an already-merged branch replays its
  commits and creates conflicts. One fresh branch per PR, branched after the previous merge lands.
- `npm run check` before every commit; `npm run build` too for config changes.
- **`useSyncExternalStore` needs a cached snapshot:** `getSnapshot` must return a stable identity,
  so `src/lib/storage.ts` caches the parsed garage/pending identification by raw stored string —
  returning a freshly parsed object each call makes React re-render forever and crashes the page.
  Keep that pattern for any new external-store reads (storage, locale).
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
