# Frontend Roulette

A random **design brief** for starting a small frontend project, without having to decide what to build.

One spin gives you a fictional client, a site goal, a brand personality and tone, a generated color palette, a font pairing, a shape language, a procedural desktop wireframe, a twist (one constraint) and a time box. You take the brief to a new repo, build it in any stack, and come back for the next one.

It is a personal practice tool: a **brief is a starting point, never code to build on**. Spins are unlimited. Re-roll until the challenge feels right.

> **Status:** v1 in progress. M1 to M3 are done, M4 is partly done (locks and downloads; the project log is next), M5 is not started. See [Roadmap](#roadmap).

## Contents

- [Quick start](#quick-start)
- [What a brief contains](#what-a-brief-contains)
- [How to use it](#how-to-use-it)
- [How it works (short version)](#how-it-works-short-version)
- [URLs](#urls)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [Tech stack](#tech-stack)
- [Quality bar](#quality-bar)
- [Documentation](#documentation)
- [Roadmap](#roadmap)

## Quick start

You need Node.js and [pnpm](https://pnpm.io). This project uses pnpm only (no npm or npx; there is no `package-lock.json`).

```bash
pnpm install
```

```bash
pnpm dev
```

Open <http://localhost:5175>. The port is fixed (`strictPort`), because the planned project log lives in `localStorage`, which is tied to the exact origin. If the port is taken, Vite stops instead of moving to another one.

To run a production build locally:

```bash
pnpm build && pnpm preview
```

The preview serves on <http://localhost:4173>.

## What a brief contains

| Part                          | What you get                                                                                                                                                                                                                                                                                |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Client**                    | Sector, business, scale, audience and a fictional name. Always labelled fictional.                                                                                                                                                                                                          |
| **Site goal**                 | One of: sell, generate leads, showcase work, inform, support a cause, sign up, register for an event.                                                                                                                                                                                       |
| **Personality and tone**      | A brand archetype (12), a position on four tone spectrums (funny/serious, formal/casual, respectful/irreverent, enthusiastic/matter-of-fact), 1 to 2 tone words and one sample headline. A tone that fights what the sector would normally sound like is flagged as a **deliberate twist**. |
| **Palette**                   | Generated in OKLCH from a harmony rule, a dominant hue and derived accents. Every role shows its hex, its `oklch()` value and its real contrast ratio. **Text on background always passes WCAG AA (4.5:1).**                                                                                |
| **Typography**                | A pairing strategy, two Google Fonts families (previewed live), a type scale ratio, heading weight, case and tracking.                                                                                                                                                                      |
| **Shape and visual language** | Corner radius, border, depth, motif, imagery, icons, texture. Or a named style (Neobrutalism, Claymorphism, Flat, Swiss, Skeuomorphism) when a twist rolls one.                                                                                                                             |
| **Page layout**               | A page archetype, a grid (printed as a label such as "9-column modular, 5 rows, regular margins, tight gutters, left axis") and a **wireframe**: 20 section types, 67 variants, drawn as SVG on a 1440 px desktop canvas with a slot role in every box.                                     |
| **Twist**                     | One constraint, such as "dark mode only", "one font only", "everything centered" or "a 404 page as the home page". Most twists are enforced in the generated brief; the rest come with a one-line tip.                                                                                      |
| **Time box**                  | 45 min, 90 min or 3 h. It caps how many sections are core. The rest are marked **stretch**.                                                                                                                                                                                                 |

## How to use it

1. **Open the app.** It shows today's brief (the seed is today's date), so the first visit of the day needs no click.
2. **Spin** for a new random brief, or type a seed in the seed box to reproduce one.
3. **Lock what you like** (palette, say) and spin again: locked dimensions keep their value, the rest are re-rolled.
4. **Read the brief.** The palette swatches, font previews and wireframe are all on the page.
5. **Take it away:** _Copy as Markdown_ for the new repo's README, _Download JSON_ for the full data, _Download SVG_ for the wireframe.
6. **Build it** somewhere else, in its own repo, in any stack.

The browser's Back button returns to the previous brief, and so does undoing a lock.

## How it works (short version)

- One **pure generator** turns a seed (plus optional locks and the data files) into a single `Brief` object. Every view only reads that object. Nothing else in the app makes random choices.
- All randomness comes from a **seeded PRNG**, so the same seed always produces the same brief. `Math.random()` is never used.
- Each dimension (palette, type, layout and so on) draws from **its own random stream**, so locking or overriding one never shifts another.
- Dimensions are generated in a **fixed order**, and dependencies only flow forward.
- The wireframe is **plain data** (page, sections, regions with a slot role), drawn by a separate SVG renderer.
- **The URL is the app's state.** There is no state library and no router.

The full picture is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## URLs

| Parameter      | Meaning                                                                                                           |
| -------------- | ----------------------------------------------------------------------------------------------------------------- |
| `?seed=…`      | Any text. The same seed reproduces the same brief. With no seed, today's date (`YYYY-MM-DD`, local time) is used. |
| `&lock=…`      | Locked dimensions, as base64url JSON. The app writes it for you. Malformed values are ignored, never an error.    |
| `?dev=variety` | **Dev only (not in production builds).** The 12-seed variety page. Add `&prefix=…&batch=…` to choose which seeds. |

Example: `http://localhost:5175/?seed=2026-11-28` always shows the same brief.

## Scripts

| Command               | What it does                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------------- |
| `pnpm dev`            | Dev server on port 5175.                                                                     |
| `pnpm build`          | Typecheck (`tsc -b`) and production build to `dist/`.                                        |
| `pnpm preview`        | Serve the production build on port 4173.                                                     |
| `pnpm test`           | Run all tests once (Vitest).                                                                 |
| `pnpm test:watch`     | Tests in watch mode.                                                                         |
| `pnpm lint`           | Lint with oxlint.                                                                            |
| `pnpm fonts:snapshot` | Rebuild `src/data/fonts.json` from Google Fonts' public metadata. Needs network. No API key. |

## Project structure

```text
docs/                    Requirements, research, and the project documentation
scripts/
  snapshot-fonts.mjs     Builds the font snapshot
src/
  App.tsx                Page shell; URL state, Spin, seed box, exports
  components/            Views that only read a Brief (BriefView, PaletteView, TypeView,
                         LayoutView, WireframeView, LockControls, CopyButton, VarietyPage)
  data/                  Versioned JSON datasets + the assembled `data` object
  generator/
    generate.ts          The pure generator and the generation order
    types.ts             Brief, Locks, Data and every dimension's types
    palette.ts           OKLCH palette + the AA guarantee
    type.ts              Font pairing, scale, Google Fonts URL
    shape.ts             Shape primitives and named styles
    layout/              grid.ts, sections.ts (67 builders), layout.ts (assembly, operators)
  lib/                   Seeded PRNG, seed and lock URL handling, Markdown/SVG/JSON export,
                         tone labels, variety check, small hooks
```

## Tech stack

- **React 19** and **TypeScript**, built with **Vite** as a static site (no server).
- **culori** for OKLCH, gamut mapping and WCAG contrast. No hand-written color math.
- **Vitest** for tests, **oxlint** for linting, **pnpm** for packages.
- Plain CSS with custom properties. No UI library, no state library, no router.
- No backend, no accounts, no AI calls. The only runtime network request is the Google Fonts stylesheet for the two fonts a brief uses.

## Quality bar

- **Deterministic:** same seed, locks and data give the same brief. Golden-value tests catch accidental changes.
- **Readable wireframes:** the tests check every layout rule over 1,000 seeds: exactly one h1, one heading per content section, no region under 56×24 px, nothing overlapping or leaving its section, and a reachable CTA when the goal needs one.
- **Accessible:** the app targets WCAG 2.2 AA with keyboard-reachable controls, visible focus, labelled toggles, live-region announcements for new briefs and copy results, and a skip link. The wireframe SVG has an accessible name and a hidden text outline of its sections.
- **Small:** about 427 KB of JavaScript (124 KB gzipped) against a 500 KB budget. The font list is roughly a quarter of it.

103 tests across 11 files run in under a second.

## Documentation

| File                                                                                                       | Read it for                                                                    |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)                                                               | How the generator, locks, layout system, palette algorithm and exports work.   |
| [docs/DATA.md](docs/DATA.md)                                                                               | Every dataset, how to edit it, and the font snapshot script.                   |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)                                                                 | Conventions, testing, step-by-step guides for common changes, troubleshooting. |
| [docs/DECISIONS.md](docs/DECISIONS.md)                                                                     | Where the build differs from the original requirements, and why.               |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Hosting on Cloudflare: what the repo provides, deploy steps, headers and custom domain. |
| [docs/Frontend Roulette v1 — Requirements.md](docs/Frontend%20Roulette%20v1%20%E2%80%94%20Requirements.md) | The original v1 requirements and acceptance criteria.                          |
| [docs/Frontend Roulette — Research.md](docs/Frontend%20Roulette%20%E2%80%94%20Research.md)                 | The research behind every dataset and rule, with sources.                      |
| [CLAUDE.md](CLAUDE.md)                                                                                     | Short project rules for Claude Code sessions.                                  |

## Roadmap

| Milestone                   | Scope                                                                                                                             | State       |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| **M1** Text brief           | Seeded spin, client, goal, personality, twist, time box, Markdown copy                                                            | Done        |
| **M2** Color and type       | Palette with the AA guarantee, font pairing with live preview                                                                     | Done        |
| **M3** Wireframe            | Shape primitives, procedural wireframe, 12-seed variety page                                                                      | Done        |
| **M4** Control and memory   | Locks, JSON and SVG download                                                                                                      | Done        |
|                             | **Project log:** "Mark as done", log list, day counter, log JSON export/import                                                    | **Next**    |
| **M5** Full data and tuning | Fill datasets to full size (about 200 niches), deferred layout operators (bleed and overlap, merge, side-rail axis), tune weights | Not started |

v1 is "done" when a spin produces a complete brief in under a second, the same seed always gives the same brief, ten spins look clearly different side by side, every palette passes AA for text, and two weeks of real use need no new feature.

**Deliberately out of v1:** backend or accounts, AI-written copy, other decks (animation, backend, database), code export, responsive or mobile wireframes, wireframe editing, settings screens.
