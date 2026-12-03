# Development guide

Setup, conventions and step-by-step guides for the changes you are most likely to make. For how the pieces fit together, read [ARCHITECTURE.md](ARCHITECTURE.md) first. For dataset formats, see [DATA.md](DATA.md).

## Setup

Requirements: Node.js and [pnpm](https://pnpm.io).

```bash
pnpm install
```

```bash
pnpm dev
```

| Command                         | Use                                                                              |
| ------------------------------- | -------------------------------------------------------------------------------- |
| `pnpm dev`                      | Dev server, <http://localhost:5175> (port is fixed; it fails rather than moving) |
| `pnpm test` / `pnpm test:watch` | Vitest, once or watching                                                         |
| `pnpm lint`                     | oxlint                                                                           |
| `pnpm build`                    | Typecheck and production build; prints bundle sizes                              |
| `pnpm preview`                  | Serve `dist/` on <http://localhost:4173>                                         |
| `pnpm fonts:snapshot`           | Rebuild the font list (needs network, no key)                                    |

Before every commit, all of these should be clean:

```bash
pnpm test && pnpm lint && pnpm build
```

## Conventions

These are also in [CLAUDE.md](../CLAUDE.md), which Claude Code reads at the start of each session.

- **pnpm only.** Use `pnpm`, `pnpm dlx` and `pnpm run`, never `npm` or `npx`. There must be no `package-lock.json`.
- **Never use `Math.random()`.** All randomness comes from the seeded PRNG in `src/lib/prng.ts`. The one exception is generating a new seed for Spin, which uses `crypto.getRandomValues`.
- **The generator is pure.** Seed, data and locks in; a Brief out. No clock, no DOM, no network, no storage.
- **Views only read the Brief.** Components never decide anything, so any random choice added to a component is a bug.
- **Keep the generation order.** New dependencies must only flow forward (see [ARCHITECTURE.md](ARCHITECTURE.md#generation-order)).
- **No state library, no router.** The URL is the state.
- **Overrides still draw.** When a twist overrides a choice, make the random draw anyway and then apply the override, so other choices do not shift.
- **Small commits, one feature each,** each leaving the app working.
- **English only** for the app and the briefs in v1.

### Web platform and React

- **Baseline target: Baseline Widely available.** Do not use volatile or origin-trial features.
- Prefer native HTML and CSS (`<dialog>`, `popover`, `oklch()`, `:focus-visible`, `text-wrap`, logical properties) over scripts.
- This project ships Google's **Modern Web Guidance** skill in `.agents/skills/modern-web-guidance/`. Check it before hand-rolling browser behavior (copy buttons, dialogs, announcements). You can also search it from the command line:

  ```bash
  pnpm dlx modern-web-guidance@latest search "light dismiss a dialog"
  ```

- React follows [react.dev](https://react.dev): function components, derive state instead of syncing it with effects, effects only for external systems (the font `<link>` is the one example), stable keys. The sample code from the guidance is plain JS; adapt it to React rather than pasting it.

### Accessibility

The app must meet **WCAG 2.2 AA**: keyboard-reachable controls, visible focus, a label on every toggle, announcements through `role="status"`, 44 px touch targets for primary controls, and color pairs verified for contrast. The app's own colors are checked with culori; the palette generator guarantees only text on background for the _briefs_.

## Testing

Vitest, with tests next to the code (`*.test.ts`). Most tests run over **hundreds or thousands of seeds**, so they check properties (a rule always holds) rather than single examples.

| File                                           | Checks                                                         |
| ---------------------------------------------- | -------------------------------------------------------------- |
| `src/lib/prng.test.ts`, `seed.test.ts`         | Determinism, golden values, seed and URL round trips           |
| `src/generator/generate.test.ts`               | Completeness, locks, tone clash, twist data, URL locks         |
| `src/generator/palette.test.ts`                | The AA guarantee over 1,000 seeds, hues, overrides             |
| `src/generator/type.test.ts`                   | Valid fonts and weights, strategies, popularity weighting      |
| `src/generator/layout/layout.test.ts`          | Every wireframe rule over 1,000 seeds, variety coverage        |
| `src/data/data.test.ts`                        | Dataset counts, consistency, blocklist, variety in 2,000 seeds |
| `src/lib/lockActions.test.ts`                  | Every dimension survives a spin through the URL                |
| `src/lib/markdown.test.ts`, `download.test.ts` | Export content and file names                                  |
| `src/lib/variety.test.ts`                      | The 12-seed variety proxy over 200 batches                     |

`src/generator/fixture.ts` is a tiny hand-made dataset used by generator tests that should not depend on the real data.

### Updating golden snapshots

Several tests freeze exact output with `toMatchInlineSnapshot`. When you change the generator or the data **on purpose**, they fail. Update them, then **read the diff** to confirm the change is the one you meant:

```bash
pnpm exec vitest run -u
git diff
```

If a golden test fails and you did not mean to change output, you changed something that alters existing seeds. Find out why before updating.

### Checking variety by eye

Open <http://localhost:5175/?dev=variety>: 12 wireframes side by side with a pass/fail check, plus _Next batch_ and a seed-prefix box. Tuning the wireframe is done here. It is excluded from production builds.

### Browser checks the tests cannot do

Clipboard writes and file downloads need a real browser with user permission. Embedded preview panes may deny clipboard access (the app then shows "Copy failed", which is correct). Try the copy and download buttons once in a normal browser after changing them.

## Recipes

### Add a section variant

1. Add the variant id to the section's `variants` list in `src/data/layout.json`.
2. Add a builder with the same id under that section in `src/generator/layout/sections.ts`. A builder takes a `Ctx` and returns `{ regions, height }`, with `y` relative to the section top. Use the shared helpers (`head`, `cells`, `stack`, `alignX`, `areaOf`).
3. Follow the rules: exactly **one heading region** if the section has a heading (none for nav and footer), no region smaller than 56 × 24, nothing overlapping, everything inside the 1440 px canvas.
4. Optionally use it in a page archetype in `layout.json`.
5. `pnpm test`. The data test fails if the catalog and builders disagree, and the 1,000-seed layout tests catch rule violations. Look at it on `?dev=variety`.

### Add a section type

Same as above, plus a new entry in `sections` in `layout.json` (`id`, `label`, `heading`, `variants`) and a new key in `BUILDERS`. If some variants must only be used by one archetype, list them in `RESERVED_VARIANTS`. Use it from a page archetype's `sections` or from `goalExtras`.

### Add or edit a page archetype

Edit `pageArchetypes` in `layout.json` (see [DATA.md](DATA.md#layoutjson)). Tune its odds with `goalWeights` and `base`. Check `?dev=variety` and the variety test.

### Add a twist

1. Add it to `src/data/twists.json`.
2. If it enforces something, use only existing override keys. For a **new key**: add it to `OVERRIDE_KEYS` (`generate.ts`), to `ResolvedOverrides` (`types.ts`), and apply it in the right generator (`palette.ts`, `type.ts`, `shape.ts` or `layout/grid.ts`). Remember to make the random draw before applying it.
3. Add a test that the twist is respected (see the "twist overrides" tests in `palette.test.ts` and `type.test.ts`).

### Add a tone word, niche, goal, archetype or name part

These are data only. See [DATA.md](DATA.md). Adding a **goal** also needs it considered in `layout.json` (`goalWeights`, `goalExtras`, and `ctaGoals` if it needs a CTA).

### Add a new brief dimension

1. Add its types, add it to `DIMENSIONS`, to `Brief` and to `Locks` in `types.ts`.
2. Write its generator in `src/generator/`, using `dimensionRng(seed, "name")`. Call it from `generate()` in the correct position of the generation order.
3. Add a validator to `validators` in `src/lib/locks.ts` and a label to `LOCK_LABELS` in `lockActions.ts`.
4. Add a view in `src/components/` and include it in `BriefView`. Add it to the Markdown export.
5. Tests: determinism, valid output over many seeds, overrides, locking. The lock test in `lockActions.test.ts` already loops over every dimension.

### Change the palette, font weighting or layout probabilities

Constants live at the top of `palette.ts`, `type.ts` and `layout.json`. After changing them, run the tests, check `?dev=variety`, and update golden snapshots.

## Production build and hosting

`pnpm build` produces a static `dist/`. The `base` is relative (`./`), so it can be served from any path. Seed links are built from `window.location`, so they use whatever host serves the app. There is no server code. Hosting on Cloudflare is described in [DEPLOYMENT.md](DEPLOYMENT.md).

`localStorage` (used by the planned project log) is **per origin**, so the log of `localhost:5175` is not visible on another host or port. The log's JSON export and import exist for that reason.

The dev-only variety page is behind `import.meta.env.DEV`, so it is not in `dist/`. Check with `grep -c "Variety check" dist/assets/*.js`: it should print `0`.

## Troubleshooting

| Problem                                                         | Cause and fix                                                                                                                                                            |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Found another Vite dev process for this project`               | A dev server is already running. Use it, or stop it first.                                                                                                               |
| `Port 5175 is already in use`                                   | The port is deliberately fixed (`strictPort`). Free the port instead of changing it.                                                                                     |
| The page has a horizontal scrollbar and content sits off-center | A wide child is stretching a grid column. The brief's grid uses `minmax(0, 1fr)` and the wireframe scrolls in its own box; keep wide children inside a scroll container. |
| Fonts show as the fallback                                      | The app needs network access to `fonts.googleapis.com`. Offline, the generic fallback family is used.                                                                    |
| `Copy failed`                                                   | The Clipboard API needs a secure context (`https:` or `localhost`) and permission. Some embedded browsers deny it.                                                       |
| Golden snapshot tests fail                                      | You changed something that affects existing seeds. See [Updating golden snapshots](#updating-golden-snapshots).                                                          |
| `pnpm fonts:snapshot` fails with `Unexpected metadata shape`    | Google changed the undocumented endpoint. The committed `fonts.json` still works; adapt `scripts/snapshot-fonts.mjs`.                                                    |
| A twist test fails with an unknown override key                 | The key is missing from `OVERRIDE_KEYS`; see "Add a twist".                                                                                                              |

## Project files that are not code

| File                                  | Purpose                                                   |
| ------------------------------------- | --------------------------------------------------------- |
| `CLAUDE.md`                           | Rules for Claude Code sessions in this repo               |
| `.agents/skills/`, `skills-lock.json` | The installed Modern Web Guidance skill and its lock file |
| `.claude/launch.json`                 | Local preview configuration (ignored by git)              |
| `.oxlintrc.json`                      | Lint configuration                                        |
