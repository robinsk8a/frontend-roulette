# Frontend Roulette

Personal web app that spins a random frontend design brief (client, goal, tone, palette, fonts, shape, procedural wireframe, twist, time box) as an initial guideline for a small project. Spins are unlimited; today's date is only the default seed. Specs: `docs/` (Requirements + Research); how it works: `README.md`, `docs/ARCHITECTURE.md`, `docs/DATA.md`, `docs/DEVELOPMENT.md`; where it differs from the requirements: `docs/DECISIONS.md`. Build in milestones M1–M5, **one step at a time**: finish, show, wait for the go-ahead. Keep the docs in step with code changes.

## Rules

- **pnpm only** (`pnpm install`, `pnpm dlx`, `pnpm run`). No `package-lock.json`.
- **Never `Math.random()`.** All randomness comes from the seeded PRNG. The only exception is creating a new seed for "Spin", which uses `crypto.getRandomValues`.
- **Generator is pure** (seed + locks in, Brief out). Views only read the Brief.
- **Generation order:** twist → time box → goal → personality (archetype + tone) → client (name needs the archetype) → voice (derived: tone clash, sample line) → palette → type → shape → layout. Dependencies only flow forward. Code: `src/generator/generate.ts`.
- **Locks pin resolved values** (`?lock=` in the URL, `src/lib/locks.ts`), not just sub-seeds. Voice is derived and never locked.
- Twist `overrides` keys are a typed contract (`OVERRIDE_KEYS`); add a key there and in `ResolvedOverrides` before using it in `twists.json`.
- **Log stores seed + locks + brief snapshot.** `dataVersion` is a stamp only; old data files are not kept.
- English only. No backend, no AI calls, no code export.
- Keep it small: no state library, no router. The URL is the state.

## Best practices

- **Baseline target:** Baseline Widely available. Do not enable volatile or origin-trial features.
- Use the `modern-web-guidance` skill (`.agents/skills/`) before hand-rolling browser behavior; prefer native HTML/CSS (`<dialog>`, `popover`, `oklch()`, `:focus-visible`).
- React: follow react.dev (derive state, effects only for external systems, stable keys).
- The app itself must meet WCAG 2.2 AA.

## Commands

- `pnpm dev` (port 5175, strict), `pnpm build`, `pnpm preview` (port 4173), `pnpm test`, `pnpm lint` (oxlint), `pnpm fonts:snapshot` (rebuilds `src/data/fonts.json`, no key needed).
- Golden tests use inline snapshots: after an intentional generator or data change, `pnpm exec vitest run -u`, then review `git diff`.
- Dev-only variety page: `?dev=variety`.
