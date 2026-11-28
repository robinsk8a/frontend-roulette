# Frontend Roulette v1 — Requirements

Nov 28, 2026 · @Robin

## Goal and success

Frontend Roulette v1 is a React web app that generates one random design brief per spin, so a designer-developer can start a small frontend project every day without deciding what to build. The research behind every dataset and rule lives in [Frontend Roulette — Research](https://claude.ai/artifact/1CLjjYw8RGawBg9woXHbAo); this doc says what to build.

- **User:** one person (Robinson), on a desktop browser. No accounts.
- **Output:** a brief, which is a reference to start a project, never code to build on. Each project lives in its own repo with any stack.
- **Brief contents:** fictional client, site goal, brand personality and tone, palette, type pairing, shape language, a procedural desktop wireframe, a twist and a time box.

### v1 is done when

1. A spin produces a complete brief in under 1 second.
2. The same seed always gives the same brief.
3. 10 consecutive spins look clearly different from each other when viewed side by side, including the wireframes.
4. Every palette has a text/background pair that passes WCAG AA (4.5:1).
5. Robinson has used it to start real projects for 2 weeks without needing a new feature to keep going.

## Scope and non-goals

v1 is one frontend "deck" in one static app. Anything not listed under "In v1" is out, and the non-goals are explicit so the build stays small.

### In v1

- Spin a full brief from a seed (random, typed, or today's date).
- Lock any single dimension and re-roll the rest.
- Show the brief on one page: text fields, palette swatches with contrast ratios, live font preview, wireframe.
- Export the brief as Markdown and JSON.
- A local log of finished projects with a day counter ("Day 12").

### Non-goals (do not build)

- **No backend, accounts or database.** Everything runs in the browser; the log lives in browser storage.
- **No AI or LLM calls.** Sample copy comes from templates.
- **No other decks** (animation, backend, database). The data model may allow them later, but no code or UI for them.
- **No code export:** no CSS, tokens or `grid-template-areas` output from the wireframe.
- **No responsive or mobile wireframes.** The app itself should not break on a laptop screen, but the wireframe canvas is desktop only.
- **No wireframe editing:** no dragging, resizing or adding boxes.
- **No sharing features** beyond copying a link that holds the seed.
- **No settings screens** beyond the lock toggles and an optional difficulty pick.

## User flow

The whole app is one screen and one loop: spin, adjust, take the brief away, come back to log the result.

1. **Open the app.** It shows today's brief, seeded by the date, so the first visit of the day needs no click.
2. **Spin** for a new random brief, or type a seed to reproduce one.
3. **Lock and re-roll:** lock the dimensions you like (for example the palette) and re-roll the rest until the brief feels like a challenge you want.
4. **Read the brief:** client, goal, personality and tone with a sample line, palette with contrast labels, fonts rendered live, shape language, wireframe, twist, time box.
5. **Take it away:** copy the seed link, or export Markdown/JSON into the new project's repo.
6. **Build** the project elsewhere, in its own repo.
7. **Log it:** come back, mark the brief as done with an optional repo or demo link and a one-line note. The day counter goes up.

## Features and acceptance criteria

Eight features make up v1. Each criterion is a check Claude Code can verify; the research doc section named in brackets holds the data and rules.

### F1 — Seeded spin

- [ ] A seedable PRNG drives every random choice; `Math.random()` is never used.
- [ ] The seed appears in the URL (`?seed=…`); opening that URL reproduces the identical brief.
- [ ] With no seed in the URL, the seed is today's date (`YYYY-MM-DD`, local time).
- [ ] A "Spin" button creates a new random seed and updates the URL.
- [ ] Each dimension draws from its own sub-seed (seed + dimension name), so locking one dimension never changes the others' results.

### F2 — Brief dimensions

Every spin fills all of these:

| Dimension | Source (research section) |
| --- | --- |
| Client: industry niche, business, scale, audience, fictional name | Topics and clients |
| Site goal (one) | Topics and clients |
| Archetype + tone profile + 1–2 tone words + language | Brand personality and tone |
| Palette with named roles | Color |
| Type pairing + scale ratio + heading style | Typography |
| Shape primitives (or a named style, if the twist rolls one) | Shape and visual language |
| Page archetype + grid + sections | Layout 1–4 |
| Twist (one constraint) | All sections; rare named style lives here |
| Time box (45 min, 90 min, 3 h) | Decided, see Decisions |

- [ ] Every dimension has at least the option counts set in the research doc.
- [ ] The site goal raises or lowers the odds of page archetypes and section types (weights, not hard rules).
- [ ] The archetype raises or lowers the odds of shape primitives and name patterns.
- [ ] When a tone clashes with the topic's usual tone, the brief labels it as a deliberate twist.
- [ ] One template-based sample sentence (a headline) shows the tone in the chosen language.

### F3 — Palette

- [ ] Generated in OKLCH in this order: pick a harmony rule, then a dominant color (base hue), then derive the remaining colors from that harmony. Chroma level, theme and neutral temperature also vary per spin.
- [ ] Out-of-gamut colors are mapped by reducing chroma, keeping lightness and hue.
- [ ] Text on background reaches at least 4.5:1 (WCAG 2 ratio, measured on final sRGB values). If it fails, the text's lightness moves until it passes; the palette is never re-rolled for this.
- [ ] Every other role pair shows its actual contrast ratio next to the swatches.
- [ ] Each swatch shows its role name and copyable hex and `oklch()` values.

### F4 — Typography

- [ ] Fonts come from a static JSON snapshot of the Google Fonts list, created by a build script. No API key ships to the browser.
- [ ] Body fonts are only serif, sans-serif or monospace.
- [ ] Picks are weighted by popularity, with a small wildcard chance.
- [ ] Only the two chosen families load, and they render the brief's heading and sample text live.

### F5 — Procedural wireframe

The algorithm is Claude Code's call (research: Layout 4). It must meet these checks:

- [ ] Output is plain data (page → sections → regions with a slot role), rendered separately as SVG on a 1440 px desktop canvas.
- [ ] Every region shows its slot role; every section shows its section name.
- [ ] Exactly one h1 per page and one heading per section.
- [ ] At least one CTA when the goal is sell, generate leads, sign up or register.
- [ ] No region smaller than the minimum size; no split deeper than the maximum depth (values tuned in testing).
- [ ] Overlap appears only when the bleed-and-overlap operator is active, and never hides a heading or CTA.
- [ ] The grid used is printed as a short label (for example "7-column asymmetric, 1:2, wide margins, left axis").
- [ ] A dev-only page renders 12 seeds side by side, to check variety.

### F6 — Lock and re-roll

- [ ] Every dimension in F2 has a lock toggle.
- [ ] "Re-roll" changes only unlocked dimensions; locked ones stay identical.
- [ ] Locks are part of the URL, so a shared link keeps them.

### F7 — Export

- [ ] "Copy as Markdown" gives a readable brief, including palette values, font names and the seed link.
- [ ] "Download JSON" gives the full brief data, including the wireframe structure.
- [ ] "Download SVG" saves the wireframe.

### F8 — Project log

- [ ] "Mark as done" saves the seed, date, an optional link and a one-line note in browser storage.
- [ ] The log lists entries newest first; each opens its brief from the seed.
- [ ] A day counter shows the number of logged projects.
- [ ] The log can be exported and imported as JSON, since browser storage can be cleared.
- [ ] Storage calls are wrapped in try/catch; if storage fails, the app still works and says the log is unavailable.

## Architecture

One pure generator turns the seed and the data files into a single Brief object, and every view only reads that object. Nothing else in the app makes random choices.

&#91;embedded content: v1 architecture · 3 inputs, 1 pure generator, 4 outputs\]

The log stores seeds, not briefs, so a logged project re-opens by running the generator again. That's also why datasets must be versioned: changing a dataset changes old seeds' briefs (see the rule below).

### Brief data model (outline)

- **Brief:** `seed`, `dataVersion`, `locks`, and one field per dimension below.
- **client:** `sector`, `niche`, `name`, `scale`, `audience`; **goal:** one of 7 goals.
- **personality:** `archetype`, `tone` (4 values, each `-1`, `0` or `1`), `toneWords`, `language`, `sampleLine`, `toneClash` (true or false).
- **palette:** `harmony`, `baseHue`, `chroma`, `theme`, `roles` (each role: name, oklch, hex), `contrast` (ratio per role pair).
- **type:** `strategy`, `headingFamily`, `bodyFamily`, `scaleRatio`, `headingWeight`, `headingCase`, `tracking`.
- **shape:** primitives (`radius`, `border`, `depth`, `motif`, `imagery`, `icons`, `texture`) or `namedStyle`.
- **layout:** `archetype`, `grid` (columns, ratio, rows, gutter, margin, axis), `breakOperators`, `sections` (type, variant, regions with rect and slot role), `gridLabel`.
- **twist**, **timeBox**.

**Versioning rule:** the seed link and log entries carry `dataVersion`. When a dataset changes, bump the version and keep the previous data files, so old seeds still reproduce the brief they gave on the day.

## Technical constraints and quality rules

The stack is fixed where Robinson decided it and left to Claude Code everywhere else, as long as the choice keeps the app static and small.

### Fixed

- **React**, built as a static site (no server rendering needed). Vite is the expected default.
- **TypeScript** for the generator and data, so the brief schema is typed.
- **No runtime network calls** except Google Fonts CSS for the two chosen families.
- **Data lives in versioned JSON files** in the repo (niches, archetypes, tone words, section catalog, font snapshot), separate from code.
- **A tested color library** (such as Color.js or culori) for OKLCH, gamut mapping and contrast. No hand-written conversion math.

### Claude Code's call

- Wireframe algorithm (within F5's checks), state management, styling approach, test runner, PRNG library.

### Quality rules

- **Generator is pure:** same seed and locks in, same brief out, with no side effects. It's unit-tested for determinism and for every F5 readability rule across 1,000 seeds.
- **The app itself meets WCAG 2.2 AA:** keyboard-reachable controls, visible focus, labels on every toggle. The tool should practice what the briefs preach.
- **Wireframe SVG has an accessible name** describing the page archetype and section count.
- **Performance:** a spin renders in under 1 second on a normal laptop; the initial load is under 500 KB of JavaScript, fonts excluded.
- **Small commits per feature,** each leaving the app working.

## Build order

The first milestone is usable for real projects on its own, before the wireframe exists. That's deliberate: Robinson starts daily projects right away, and real use decides what matters next.

1. **M1 — Text brief (usable):** F1 seeded spin + text dimensions from F2 (client, goal, archetype, tone, twist, time box) with a small starter dataset + Markdown copy from F7. *Gate: Robinson starts his first project from it.*
2. **M2 — Color and type:** F3 palette and F4 fonts, rendered on the brief page.
3. **M3 — Wireframe:** F5, including the 12-seed variety page. Shape primitives join here, since they show in the wireframe.
4. **M4 — Control and memory:** F6 lock and re-roll, F8 project log, JSON and SVG export.
5. **M5 — Full data and tuning:** fill every dataset to the research doc's counts, including the \~200 niches, and tune weights using the variety page.

Each milestone ends with the app running and working on localhost. No milestone starts until the one before passes its checks. If M3 runs long, M1–M2 still deliver value, and that is the signal to simplify the algorithm, not to add to it.

## Decisions and open questions

Robinson answered these on 2026-11-28. One item stays open, and Claude Code uses its default until it's decided.

| Question | Decision |
| --- | --- |
| Palette order | Harmony first, then a dominant color, then the remaining colors from that harmony with the right contrast (now explicit in F3) |
| Time box values | 45 min, 90 min, 3 h; change after use if needed |
| Difficulty | Not in v1; can be added later if it proves useful |
| Niches dataset | Decide after real use; Claude Code ships a small starter set in M1 |
| Hosting | Localhost only for v1; Robinson adds hosting instructions later if wanted |
| App UI language | English |
| Repo name | `frontend-roulette`, created by Robinson on his Mac |

- [ ] **Still open — twist catalog:** default starter set of \~15: CSS only, no images, max 3 colors, one font only, dark mode only, keyboard-first, one micro-interaction required, no border-radius, everything centered, single scroll-driven animation, all text in caps, RTL layout, print stylesheet, 404 as the home page, a named visual style. Edit anytime; the list is a data file.
