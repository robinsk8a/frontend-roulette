# Data

All content the generator chooses from lives in JSON files in [src/data/](../src/data/), separate from code. The code only knows how to combine them. [src/data/index.ts](../src/data/index.ts) assembles the files into one `data` object (typed as `Data` in [src/generator/types.ts](../src/generator/types.ts)).

[src/data/data.test.ts](../src/data/data.test.ts) checks the datasets for consistency, so most editing mistakes fail a test instead of a spin. Run `pnpm test` after any change.

## Read this before editing: seeds change

A seed picks items **by position and by weight**. Adding, removing, reordering or reweighting entries changes what existing seeds produce. That is normal and fine for a practice tool, but know that:

- A link or seed from before the edit may now show a different brief.
- The **project log stores a snapshot of each brief** next to its seed (planned in M4), so logged projects still open exactly as they were. The Markdown you copied into a project repo is the other permanent record.
- `version` in `config.json` is a **stamp only**. Bump it when you change data on purpose. Old data files are not kept.
- Golden tests will fail after a data change. Review the diff and update them ([DEVELOPMENT.md](DEVELOPMENT.md#updating-golden-snapshots)).

## Files at a glance

| File | Holds | Size now |
| --- | --- | --- |
| `config.json` | Goals, time boxes, scales, audiences, the data `version` | 7 goals, 3 time boxes |
| `archetypes.json` | The 12 brand archetypes | 12 |
| `tone-words.json` | NN/g tone words with the tone positions they fit | 37 |
| `sectors.json` | The 20 NAICS-based sectors, their usual tone and niches | 20 sectors, 40 niches |
| `names.json` | Name patterns, name parts, a brand blocklist | 6 patterns, about 110 parts |
| `sample-lines.json` | Headline templates per tone position | 3 per position |
| `twists.json` | Twists, named styles and their shape presets | 15 twists, 5 styles |
| `layout.json` | Page archetypes, section catalog, grid options, break operators | 8 page archetypes, 20 sections, 67 variants |
| `fonts.json` | **Generated.** Google Fonts snapshot | 1,242 families |

## Tone model

Four spectrums, each stored as `-1`, `0` or `1`:

| Key | -1 | 0 | 1 |
| --- | --- | --- | --- |
| `funnySerious` | funny | balanced | serious |
| `formalCasual` | formal | balanced | casual |
| `respectfulIrreverent` | respectful | balanced | irreverent |
| `enthusiasticMatterOfFact` | enthusiastic | balanced | matter-of-fact |

Three positions per spectrum give 81 tone profiles. Twelve archetypes on top give 972 distinct personalities.

## `config.json`

```json
{
  "version": "1",
  "goals": [{ "id": "sell", "label": "Sell" }],
  "timeBoxes": [{ "id": "90m", "label": "90 min", "minutes": 90, "maxSections": 5, "weight": 1.5 }],
  "scales": ["solo", "local", "regional", "national", "global"],
  "audiences": { "who": ["students"], "context": ["on mobile, in a hurry"] }
}
```

- `maxSections` is how many **content** sections are core for that time box (nav and footer are always core). The rest are flagged stretch.
- `weight` is optional and defaults to 1. An audience is one `who` plus one `context`.
- Goal ids are referenced by `layout.json` (`goalWeights`, `goalExtras`, `ctaGoals`). If you rename a goal id, update them.
- Goals listed in `layout.json` → `ctaGoals` (sell, leads, signup, event) are guaranteed a reachable CTA.

## `archetypes.json`

```json
{ "id": "ruler", "label": "Ruler", "drive": "Control, stability", "roundness": -1,
  "namePatternWeights": { "founder": 3, "studio": 1.5, "compound": 0.5 } }
```

- `roundness`: `1` leans toward round shapes, `-1` toward angular, `0` neutral. It nudges shape odds only.
- `namePatternWeights` multiplies a name pattern's weight for this archetype (unlisted patterns are ×1). Keys must be real ids from `names.json`.

## `tone-words.json`

```json
{ "word": "authoritative", "fits": { "funnySerious": 1, "formalCasual": -1 } }
```

`fits` lists the tone positions the word suits (only `-1` or `1`). A word is eligible only if **all** its listed positions match the spin's tone. If none match fully, partial matches are used. The tests require that every non-neutral position has at least one word.

## `sectors.json`

```json
{ "id": "health", "label": "Health care and social assistance",
  "usualTone": { "funnySerious": 1, "formalCasual": -1, "respectfulIrreverent": -1, "enthusiasticMatterOfFact": 1 },
  "niches": ["family dental clinic", "physiotherapy studio"] }
```

- The 20 sectors follow the NAICS top level (see the research doc). Niches are hand-written, plain-language, web-friendly businesses. Quality beats count: 20 sectors × 10 good niches is the M5 target.
- `usualTone` is how a brand in that sector would normally sound. When a spin's tone opposes it on **two or more** spectrums, the brief labels it a **deliberate twist** (`CLASH_THRESHOLD` in `generate.ts`).
- Niches must be unique across all sectors. Write them so "the {niche}" reads naturally ("the family dental clinic").

## `names.json`

```json
{ "patterns": [{ "id": "founder", "template": "{founder} & Co." }],
  "parts": { "founder": ["Alvarez", "Okafor"] },
  "blocklist": ["google", "apple"] }
```

- `{token}` in a template is replaced by a random entry of `parts[token]`. Each token occurrence picks independently.
- `blocklist` holds **lowercase real brands**. A generated name that matches one exactly is re-drawn (up to 10 times). A test expands every possible name from every pattern and fails if any hits the blocklist, so adding a brand that a pattern can produce will flag it. Briefs are always labeled "fictional client".

## `sample-lines.json`

One headline per brief, picked from templates for one non-neutral tone position (or the `neutral` list when all four are balanced):

```json
{ "neutral": ["Welcome to {name}, the {niche}."],
  "funnySerious": { "-1": ["{name}, the {niche} that takes everything seriously except itself."], "1": ["…"] } }
```

Placeholders: `{name}`, `{niche}`, `{goal}`. Every non-neutral position needs at least 3 lines (tested). Write lines so they read with any niche: they all use "the {niche}".

## `twists.json`

```json
{ "id": "dark-only", "label": "Dark mode only", "weight": 1,
  "overrides": { "palette.theme": "dark" },
  "tip": "Set color-scheme: dark so native controls match." }
```

- A twist with **empty `overrides`** is a rule you follow while building. A twist **with overrides** is enforced in the generated brief.
- Override keys are a typed contract. The allowed keys are `OVERRIDE_KEYS` in `generate.ts` and `ResolvedOverrides` in `types.ts`. A key used in `twists.json` that is not in that list fails a test.
- `"shape.namedStyle": "roll"` means "pick one of the named styles".
- Each `namedStyles` entry carries `primitives`, the shape preset it applies (radius, border, depth, motif, texture).
- `weight` tunes how often a twist appears (all 1 today).

Currently enforced overrides: `palette.theme`, `palette.accentCount`, `palette.harmony`, `type.strategy`, `type.headingCase`, `shape.radius`, `shape.imagery`, `shape.namedStyle`, `layout.axis`, `layout.archetype`.

## `layout.json`

| Key | Meaning |
| --- | --- |
| `grid.types` | Grid types with weights (manuscript, column, asymmetric, modular, hierarchical). |
| `grid.columns` | Allowed column counts. |
| `grid.ratios` | Asymmetric column ratios, e.g. `[1, 2]`, `[1, 1.618]`. |
| `operators` | Probability of each break operator (`reorder`, `drop-hero`, `repeat`, `invert-density`). |
| `pageArchetypes` | Ordered section lists per page type, plus goal weights. |
| `goalExtras` | Extra sections a goal makes more likely. |
| `ctaGoals` | Goals that must have a CTA in the core page. |
| `sections` | The section catalog: id, label, whether it carries a heading, and its variant ids. |

Gutter (8, 24, 48 px) and margin (32, 80, 160 px) sizes are constants in `grid.ts`.

A page archetype entry:

```json
{ "id": "portfolio", "label": "Portfolio / studio", "goalWeights": { "showcase": 8 }, "base": 0.6,
  "sections": [["nav"], ["hero", ["type-only", "asymmetric", "bleed"]], ["gallery"], ["footer"]] }
```

- Each section is `[sectionId, variant?]`. The variant can be one id, a **list to pick from**, or omitted (a random one, skipping reserved variants: hero `poster` and `product`, nav `masthead`).
- `goalWeights[goal]` multiplies this archetype's odds for that goal. `base` is the odds for unlisted goals (default 1). Lower `base` makes an archetype rarer: `single-screen` is 0.2.
- Set `"tall": true` for full-screen-chapter pages (storytelling).
- **The catalog and the code must match exactly.** Every variant listed under a section needs a builder in `sections.ts`, and a test fails otherwise (see [DEVELOPMENT.md](DEVELOPMENT.md#add-a-section-variant)).

## Font snapshot

`fonts.json` is **generated**, committed, and never fetched by the app. Rebuild it with:

```bash
pnpm fonts:snapshot
```

- **Source:** `https://fonts.google.com/metadata/fonts`, the public metadata the Google Fonts website itself uses. It needs no API key, and it includes a popularity ranking and the real weights, which the official Developer API does not give.
- **Caveat:** it is **not a documented API**. The script checks the response shape and fails loudly if it changes. The committed snapshot keeps working either way.
- **Filter:** families that have a Latin subset, a Latin or unspecified primary script, are not symbol or emoji fonts, and have at least one upright weight.
- **Fields kept:** `family`, `category` (`sans-serif`, `serif`, `monospace`, `display`, `handwriting`), `rank` (1 is most popular) and `weights`. For variable fonts, weights are every hundred inside the font's weight range. About 109 KB, one family per line for readable diffs.
- Because it changes which fonts exist and their ranks, regenerating it changes which fonts old seeds pick.

The snapshot in the repo was taken on 2026-11-30. Pairing strategies and weighting live in code (`type.ts`); only the font list is data.

## Growing the data (M5)

- **Niches:** from 40 to about 200 (10 per sector). The most valuable data to hand-write.
- **Sample lines:** more templates per tone position, so repeated sectors do not repeat sentences.
- **Name parts and patterns:** more parts reduce repeats. Keep the blocklist test passing.
- **Twists:** the list is meant to be edited after real use. Remove twists you skip, add ones you wish you had.
- **Tone words:** the 37 were written from memory of the NN/g list and the fit tags are judgement calls. Compare them with the [NN/g article](https://www.nngroup.com/articles/tone-voice-words/).
