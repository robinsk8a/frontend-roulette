# Architecture

How Frontend Roulette is put together, and the rules that keep it predictable. For what each dataset holds, see [DATA.md](DATA.md). For how to change things, see [DEVELOPMENT.md](DEVELOPMENT.md).

## The one idea

```text
 seed (text) ─┐
 locks (URL)  ├─►  generate()  ─►  Brief  ─►  views, Markdown, JSON, SVG
 data (JSON) ─┘     pure, seeded
```

`generate(seed, data, locks)` in [src/generator/generate.ts](../src/generator/generate.ts) is a **pure function**. It reads the seed, the datasets and the locks, and returns one `Brief` object. It has no side effects, no clock, no `Math.random()`, and it does no DOM work. Everything the user sees is a read-only view of that object.

Consequences that the rest of the design leans on:

- The same inputs always give the same brief, so a seed in a URL is a complete reference to a brief.
- It is unit-testable over thousands of seeds in under a second.
- Rendering (React, SVG) can change without touching generation, and the other way around.

## Randomness

[src/lib/prng.ts](../src/lib/prng.ts):

- Any text seed is hashed to 32 bits (xmur3), then drives **mulberry32**.
- `createRng(seed)` gives `next()`, `int(max)`, `pick(items)`, `weighted(items, weights)` and `chance(p)`.
- `dimensionRng(seed, "palette")` makes a **separate stream per dimension** (`seed::palette`). One dimension consuming more random numbers never changes another dimension's result.
- The only real randomness is creating a new seed for the Spin button, in [src/lib/seed.ts](../src/lib/seed.ts), which uses `crypto.getRandomValues`.

Golden-value tests in `prng.test.ts` freeze the exact output for fixed seeds. If you change the hash or the generator, they fail on purpose, because every old seed would produce a different brief.

### Overrides never shift draws

Where a twist can override a choice (palette theme, font strategy, grid axis and so on), the generator **still makes the random draw**, then applies the override. That keeps every other choice in that dimension identical with or without the twist. Tests assert it.

## Generation order

Dependencies only flow forward:

```text
twist → time box → goal → personality → client → voice → palette → type → shape → layout
```

| Step | Depends on | Notes |
| --- | --- | --- |
| twist | nothing | Rolls one twist; a "named style" twist also rolls which style. Its `overrides` constrain later steps. |
| time box | nothing | 45 min, 90 min or 3 h. Caps how many sections are core. |
| goal | nothing | One of seven. Shifts the odds of page archetypes and extra sections. |
| personality | nothing | Archetype, tone profile (four positions), 1 to 2 tone words. |
| client | personality | The fictional name pattern depends on the archetype, which is why personality comes first. |
| voice | personality, client, goal | **Derived, never locked.** Tone clash flag and the sample headline. |
| palette | twist overrides | Theme, accent count and harmony can be overridden. |
| type | twist overrides | Strategy and heading case can be overridden. |
| shape | personality, twist | Archetype roundness nudges the odds. A named style replaces the primitives. |
| layout | goal, time box, twist overrides | The wireframe. |

## The Brief

Defined in [src/generator/types.ts](../src/generator/types.ts):

```text
Brief
  seed, dataVersion, locked[]          which dimensions were locked
  twist        { id, label, tip, overrides }
  timeBox      { id, label, minutes, maxSections }
  goal         { id, label }
  personality  { archetype, tone (4 × -1|0|1), toneWords[] }
  client       { sector, niche, scale, audience, name }
  voice        { usualTone, toneClash, sampleLine }       derived
  palette      { harmony, baseHue, chroma, theme, neutral, accentCount, roles[], contrast[] }
  type         { strategy, headingFamily, bodyFamily, scaleRatio, headingWeight, headingCase, tracking, load[] }
  shape        { radius, border, depth, motif, imagery, icons, texture, namedStyle? }
  layout       { timeBox, recipe, archetype, grid, gridLabel, density, breakOperators[], width, height, sections[] }
```

Everything in a brief is plain, JSON-serializable data. "Download JSON" is `JSON.stringify(brief)`.

## URL as state

There is no state library and no router. [src/lib/useSearch.ts](../src/lib/useSearch.ts) subscribes React to `location.search` (back and forward through `popstate`, our own pushes through a custom event). `App` derives the brief with `useMemo` from the query string.

- `seed`: see [src/lib/seed.ts](../src/lib/seed.ts). Missing or blank means today's local date.
- `lock`: see [src/lib/locks.ts](../src/lib/locks.ts).
- Spin and the seed box call `navigate()`, which uses `history.pushState`, so Back returns to the previous brief.

## Locks

A lock **pins the resolved value** of a dimension, not just a sub-seed. Why: dimensions depend on earlier ones (the layout depends on the goal, the name on the archetype). A pinned seed alone would change if an upstream dimension changed. A pinned value cannot.

- The nine lockable dimensions are `twist`, `timeBox`, `goal`, `personality`, `client`, `palette`, `type`, `shape` and `layout`. Voice is derived and is never locked.
- Locks travel in the URL as `?lock=<base64url(JSON)>`. Decoding validates the shape of each lock and **silently drops anything malformed**, so a bad link can never crash the app.
- **Layouts are the exception:** pinning a whole wireframe would add about 10 KB to the URL. A layout lock stores only its **recipe** (`seed`, goal, time box, overrides). `generate()` regenerates the layout from the recipe, which is identical because generation is pure. A locked layout also remembers its own time box, so its "stretch" flags stay correct if you re-roll the time box.
- `toggleLock()` in [src/lib/lockActions.ts](../src/lib/lockActions.ts) flips a lock using the brief currently on screen.
- There is a single **Spin** button. It sets a new seed and keeps the lock parameter, so with nothing locked it is a full re-roll.

Tests (`lockActions.test.ts`) lock each dimension in turn, round-trip it through the URL encoding, and check it survives 40 spins.

## Palette

[src/generator/palette.ts](../src/generator/palette.ts), in the order the requirements fix:

1. Pick a **harmony** (monochromatic, analogous, complementary, split-complementary, triadic, tetradic).
2. Pick a **dominant color**: a base hue 0 to 359. This is the primary color.
3. Derive 1 to 3 **accents** by rotating the hue by the harmony's offsets.
4. Chroma level (muted, balanced, vivid), theme (light, dark, mid-tone) and neutral temperature (warm, cool, pure) also vary.
5. Build every role in OKLCH from a per-theme lightness plan.
6. **Gamut-map** into sRGB by reducing chroma while keeping lightness and hue (culori `toGamut`), never by per-channel clamping.
7. **The AA guarantee:** measure text on background with the WCAG 2 ratio **on the final hex values**. If it is below 4.5:1, move the text's lightness away from the background in steps of 0.01 (hue and chroma kept) until it passes. The palette is never re-rolled, which would bias results toward easy palettes.
8. Every other pair (muted text, primary, accents, border, text on surface) is **not** forced. Its real ratio is shown with a verdict: "passes AA", "large text and UI only" or "fails AA". Low contrast is information, not a hidden bug.

The `oklch` and `css` values on each role are read back from the final hex, so what you copy matches what you see.

## Typography

[src/generator/type.ts](../src/generator/type.ts):

- Four strategies: **single family**, **classification contrast** (serif with sans, either way), **display + neutral** and **mono accent**.
- Fonts come from the committed snapshot ([DATA.md](DATA.md#font-snapshot)). Picks are **weighted by popularity** (`1 / (rank + 20) ** 0.9`) with a 10% **wildcard** that picks uniformly from the whole pool.
- Body fonts are only serif, sans-serif or monospace. Display and handwriting fonts go to headings only.
- The heading weight is snapped to a weight the family really has. `load` lists exactly which weights to request, so the Google Fonts URL never asks for a missing weight (which would fail the whole request).
- `googleFontsUrl()` builds the CSS URL. `TypeView` injects it as a `<link>` and removes it when the brief changes, so only the two chosen families load.

## Shape

[src/generator/shape.ts](../src/generator/shape.ts) draws seven independent primitives. Each archetype has a `roundness` (1 round, -1 angular, 0 neutral) from the research: Caregiver, Innocent, Lover and Jester lean round, Ruler, Sage, Hero and Outlaw lean angular. It changes **odds, never rules**, so contradictions still appear. A named-style twist replaces the primitives with that style's preset (stored with the style in `twists.json`).

## Layout (the wireframe)

[src/generator/layout/](../src/generator/layout/). The output is data: page → sections → regions, each region a rectangle with one **slot role** (`heading`, `eyebrow`, `body`, `media`, `cta`, `link`, `list`, `card`, `stat`, `quote`, `logo`, `form`, `nav`, `meta`, `decor`).

### How a layout is assembled ([layout.ts](../src/generator/layout/layout.ts))

1. **Page archetype**, weighted by the goal (event goals favor the event layout and so on). The weights bias, they never exclude. `base` sets the odds for goals not listed.
2. **Grid** ([grid.ts](../src/generator/layout/grid.ts)): type (manuscript, column, asymmetric, modular, hierarchical), columns, an optional 1:2-style ratio, rows for modular grids, gutter, margin and alignment axis. Columns are tightened until every track is at least 56 px, so no region can become a sliver. The grid is printed as a short label.
3. **Base sections** come from the archetype's ordered list. An entry may name one variant, a list of variants to pick from, or nothing (a random non-reserved variant).
4. **Goal extras:** 0 to 2 extra sections that suit the goal, inserted before the footer.
5. **Break operators**, each applied with its own probability: **drop hero** (replaced by a gallery, content block or bento), **reorder** (a late section moves to just after the lead), **repeat** (a section repeats with a different variant) and **invert density** (the whole page goes sparse or dense).
6. **Build** every section with its variant builder ([sections.ts](../src/generator/layout/sections.ts)). Builders use a few shared primitives (`head`, `cells`, `stack`) and return regions relative to the section top.
7. **Time box:** content sections beyond `maxSections` are flagged `stretch`. Nav and footer are always core.
8. **CTA rule:** if the goal is sell, leads, sign-up or event and no core section has a CTA, a CTA band is inserted after the lead section and labeled `added`.
9. **Stack** the sections into page coordinates and number the headings.

### Rules the tests enforce (over 1,000 seeds)

- Exactly **one h1** per page, and it is the first heading.
- Every content section has **exactly one heading**; nav and footer have none.
- No region smaller than **56 × 24 px**.
- Every region stays inside its section and the **1440 px** canvas.
- **Nothing overlaps.** (The bleed-and-overlap operator is planned for M5, so overlap is currently never allowed.)
- Sections stack without gaps. All coordinates are whole pixels.
- A reachable CTA in the core page when the goal needs one.
- Every section variant, page archetype, grid type and operator actually occurs.

### Variety

The wireframe's biggest risk is "10,000 bowls of oatmeal": pages that differ numerically but look alike. Variety comes from large choices (archetype, grid, lead section, density, operators), not small offsets. The dev-only page `?dev=variety` shows 12 seeds at once, and [src/lib/variety.ts](../src/lib/variety.ts) turns "do they look different" into a check: at least 6 distinct archetype and grid pairs, at least 5 distinct lead sections, and at most 2 neighbouring pairs sharing a lead. A test requires 85% of 200 random batches to pass (currently 93%). The check allows neighbours to repeat because seeds are independent: demanding none would fail about 4 batches in 5.

### Rendering ([WireframeView.tsx](../src/components/WireframeView.tsx))

The renderer reads `Layout` and the shape choice and makes no decisions. Box corners, stroke weight and depth (soft, hard-offset, layered shadows) follow the shape primitives. Each region shows its role (and h1 or h2), each section shows its name and variant in a left gutter, and stretch sections are drawn faded. The SVG has an accessible name, and a visually hidden list repeats the sections for screen readers. It is wider than the card on small screens and scrolls inside its own box, so labels stay readable.

## Exports

- **Copy as Markdown** ([markdown.ts](../src/lib/markdown.ts)): a readable brief with the raw seed, the link, palette table, fonts with the Google Fonts URL, shape, layout and twist. Briefs always carry the raw seed as text, because a link to `localhost` may stop working.
- **Download JSON:** the whole brief, wireframe structure included.
- **Download SVG** ([exportSvg.ts](../src/lib/exportSvg.ts)): clones the live wireframe, copies in only the wireframe's own CSS rules, replaces `var(--x)` with the current values and converts `oklch()` to hex, so any SVG viewer or design tool opens it. It uses the colors of the current theme.
- Clipboard use follows the Modern Web Guidance copy-button pattern ([useCopy.ts](../src/lib/useCopy.ts)): one `role="status"` region outside the buttons, both outcomes announced, the button never disabled, repeat clicks restart the timer.

## Testing strategy

| Kind | Where | Catches |
| --- | --- | --- |
| Golden values | `prng`, `generate`, `palette`, `type`, `layout` tests | Accidental changes that would alter old seeds |
| Properties over 1,000+ seeds | `layout.test.ts`, `palette.test.ts`, `type.test.ts`, `data.test.ts` | Layout rules, the AA guarantee, valid fonts and weights, dataset coverage |
| Round trips | `lockActions.test.ts`, `seed.test.ts` | URL encoding of seeds and locks |
| Data consistency | `data.test.ts`, `layout.test.ts` | Every template token has parts, every section variant has a builder |
| Variety | `variety.test.ts` | The "looks different" proxy across 200 batches |

Golden values are `toMatchInlineSnapshot` calls. When you change the generator or data on purpose, review the diff and update them (see [DEVELOPMENT.md](DEVELOPMENT.md#updating-golden-snapshots)).

## Constraints that shape the code

- Static build only; no backend, accounts or database.
- No runtime network calls except the Google Fonts stylesheet for the two chosen families.
- No AI calls: sample copy comes from templates.
- Desktop-only wireframe canvas (1440 px).
- English only in v1.
- A tested color library, no hand-written color conversion.
