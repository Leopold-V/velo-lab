<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Velo Lab — project rules

Read `docs/SPEC.md` before starting any feature. If a change conflicts with the spec, update the
spec in the same PR (or ask first).

## Commands

- `npm run dev` — dev server
- `npm run check` — lint + typecheck + format check + tests (must pass before every commit)
- `npm run build` — production build (CI runs it too)
- `npm run format` — auto-format

## Architecture

- `src/domain/` — pure business logic (schemas, compatibility rules, matching, totals).
  No I/O, no React, no `fetch`, no `process.env`. Everything here is unit-tested.
- `src/lib/` — infrastructure (env, Token Factory client, storage, rate limiting).
- `src/app/` — Next.js routes and route handlers. Keep handlers thin: validate input, call
  domain/lib, return output.
- `src/components/` — React UI components.
- `data/` — catalog and price offers as JSON. Every component needs at least one source URL.
  To add or update parts, follow the `catalog-research` skill (`.claude/skills/catalog-research/SKILL.md`).

## Non-negotiable rules

1. **No invented numbers.** Weights, prices and specs come only from `data/` with a source. AI
   output never supplies specs.
2. **Compatibility is code, not AI.** Rules live in `src/domain/compatibility` with tests; the text
   model only explains results.
3. **Validate every boundary with zod:** API inputs, AI outputs, JSON data, `localStorage`.
4. **Secrets stay server-side.** Only `src/lib/env.ts` reads `process.env`. Never import `src/lib/ai`
   or `src/lib/env` from a client component. Never commit `.env*` files (except `.env.example`).
5. **Photos are private:** strip EXIF before upload, never store or log photo content.

## Code style

- TypeScript strict; no `any` (use `unknown` + zod). No non-null assertions without a comment.
- Prefer small pure functions and named exports.
- Tests next to the code: `foo.ts` → `foo.test.ts`. New domain logic ships with tests
  (happy path + edge cases). Write the test first for compatibility rules.
- UI: follow the `velo-lab-ui` skill (`.claude/skills/velo-lab-ui/SKILL.md`): design tokens only,
  mobile first (375 px), accessible (labels, keyboard, not colour-only signals), anti-slop checklist.

## Git workflow

- Never push directly to `main`. One branch per change: `feat/…`, `fix/…`, `docs/…`, `chore/…`.
- Small PRs (one feature or fix). Fill in the PR template. Squash-merge when CI is green.
- Commit messages: Conventional Commits (`feat: add freehub compatibility rule`).
- Next.js 16 differs from older versions: check `node_modules/next/dist/docs/` before using an API.
