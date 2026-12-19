# Velo Lab

**Snap your bike, then try any upgrade before you spend a euro.**

Velo Lab is a digital garage for cyclists. Take a photo of your bike, and a vision-language model
identifies its components. Then swap any part (wheels, groupset, tires, saddle…) and instantly see
the difference in weight and price, with compatibility checks and the best current prices.

Built for the [Nebius AI Builder Hackathon](https://nebiusaibuilderhackathon.devpost.com/).

> 🚧 Work in progress.

## How Nebius is used

- **Nebius Token Factory**: a vision-language model identifies components from photos, and a text
  model explains compatibility and swap results. All inference goes directly through the
  Token Factory API.

## Getting started

Requirements: Node.js 22 (see `.nvmrc`).

```bash
npm install
cp .env.example .env.local   # then fill in your Token Factory key and model IDs
npm run dev                  # http://localhost:3000
```

## Scripts

| Command             | What it does                                   |
| ------------------- | ---------------------------------------------- |
| `npm run dev`       | Start the dev server                           |
| `npm run build`     | Production build                               |
| `npm run lint`      | ESLint                                         |
| `npm run typecheck` | TypeScript type check                          |
| `npm run format`    | Format all files with Prettier                 |
| `npm test`          | Run unit tests (Vitest)                        |
| `npm run check`     | Lint + typecheck + format check + tests, in CI |
| `npm run eval`      | Measure photo identification accuracy          |

## Evaluation

Identification accuracy is measured on our own labelled photos with `npm run eval` (brand and model
accuracy per part, latency, token usage). Photos and results stay local; see
[eval/README.md](./eval/README.md) for the step-by-step guide.

## License

[MIT](./LICENSE)
