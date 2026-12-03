# Decisions

Where the build differs from, or fills a gap in, [the original requirements](Frontend%20Roulette%20v1%20%E2%80%94%20Requirements.md), and why. The requirements doc is kept as written; this file is the current truth when they disagree.

Dates are 2026-11-28 to 2026-11-30.

## Changed from the requirements

| Topic | Requirements said | Built | Why |
| --- | --- | --- | --- |
| **Log storage** | Store seeds; keep old data files so old seeds reproduce | Store the seed, the locks **and a snapshot of the brief**. `version` is a stamp; old data files are not kept | Datasets change in M5 after you have already logged projects. Keeping every old data file forever is a lot of weight for a personal tool. |
| **Time box** | A label | Caps how many content sections are core; the rest are marked **stretch** | A 45-minute project with a 10-section landing page is not possible. |
| **Language** | English or Spanish copy | **English only** in v1 | Halves the content to write. Can come back after real use. |
| **Re-roll** | Separate "Spin" and "Re-roll" | **One Spin button** that keeps locked dimensions | With nothing locked it is a full spin; one control is simpler. |
| **Locks** | Each dimension draws from its own sub-seed, so locking never changes others | Locks **pin the resolved value** (the layout pins a small recipe) | Dimensions depend on earlier ones (layout on goal, name on archetype). A pinned sub-seed would change when its upstream changed. |
| **Generation order** | Client and goal, then archetype | Goal → personality → **client** | The client's name pattern depends on the archetype. |
| **Voice** | Part of personality | A separate, **derived** field that is never locked | The sample headline and the tone-clash flag depend on the client as well. |
| **Tone clash** | A clash is flagged when tone fights the topic | Needs **two or more** opposing spectrums | With one, 72% of briefs were flagged and the label meant nothing. Now about 25%. |
| **Fonts** | Snapshot from the Google Fonts Developer API, built with an API key | Snapshot from Google Fonts' **public metadata, no key** | No key to manage, and it carries popularity rank and real weights. Trade-off: the endpoint is undocumented, so the script validates it and the snapshot is committed. |
| **Pairing strategies** | Six | **Four** (single, classification contrast, display + neutral, mono accent) | Superfamily and same-designer pairing need curated data. The designer field exists in the metadata, so "same designer" is possible later. |
| **Twists** | About 15, including RTL and a named style | 15, **RTL removed, "monochrome palette" added**. Glassmorphism excluded from named styles | RTL needs non-Latin fonts. Glassmorphism breaks the AA guarantee. Each twist has `overrides` and a tip. |
| **Wireframe algorithm** | Mix of template variants, grid placement and recursive subdivision | Template variants plus column-span placement. **No recursive subdivision** | Variety comes from large choices, and subdivision risks slivers and noise. |
| **Break operators** | Seven | **Four**: drop hero, reorder, repeat, invert density | Bleed-and-overlap, merge and side-rail axis swap are deferred to M5. Until bleed exists, overlap is never allowed. |
| **Variety check** | "10 spins look clearly different" | A measurable proxy: at least 6 archetype+grid pairs, 5 distinct leads, at most 2 neighbouring repeats | "No two neighbours share a hero" cannot hold with independent seeds (a clean run is about 1 batch in 5). 93% of random batches pass. |
| **Difficulty** | "Optional difficulty pick" listed under settings | Not built | The decisions table already said not in v1. |
| **Hosting** | Localhost only | Cloudflare Workers static assets at `roulette.robinsk8a.com`, uploaded by hand. See [DEPLOYMENT.md](DEPLOYMENT.md) | The testing phase on localhost is over. |

## Added beyond the requirements

- **Tip per twist**, shown in the brief and the Markdown. Delete the `tip` lines if they get noisy.
- **Dev-only variety page** at `?dev=variety` (the requirements asked for one; this adds a pass/fail check and batch navigation).
- **Fixed dev and preview ports**, because `localStorage` is per origin.
- **Orange monochrome theme** for the app, light and dark, with checked contrast.
- **A "page archetype base odds"** setting, so rare layouts (single-screen, storytelling) stay rare.
- **Hidden section outline** next to the wireframe for screen readers.

## Tooling choices (left open by the requirements)

| Choice | Pick | Reason |
| --- | --- | --- |
| Package manager | pnpm only | No duplicate dependencies on the machine. |
| State | The URL, `useMemo`, no library, no router | The brief is a pure function of the URL. |
| Styling | Plain CSS with custom properties | Nothing to learn or ship. |
| Color library | culori | OKLCH, gamut mapping and WCAG contrast, tree-shakable. |
| PRNG | Small hand-written mulberry32 with golden tests | About 20 lines, no dependency, output frozen by tests. |
| Linter | oxlint (the Vite template's default) | Fast; covers the React hook rules. |
| Tests | Vitest | Same toolchain as Vite. |
| Web best practices | Google's Modern Web Guidance skill, Baseline Widely available target | Keeps the code on current platform features. |

## Still open

- **"Day N" counter:** it is the **number of logged projects**, not a streak. Change this if you want streak behavior.
- **The twist list:** edit it after real use; it is a data file.
- **Niches:** M1 shipped 40; the 200-niche set is M5 and the most valuable thing to hand-write.
- **Tone words:** the 37 were written from memory of the NN/g list. Verify them against the article.
