# Frontend Roulette — Research

Nov 28, 2026 · @Robin

## Purpose and scope

This doc is the research input for the Frontend Roulette v1 requirements, which Claude Code will plan and build from. It collects patterns, parameters and sources; it does not decide algorithms.

- **Product:** a React web app that spins a random design brief for a daily frontend project.
- **Wireframes are demonstrative:** a visual prompt, never a starting codebase. Each project lives in its own repo, with any stack.
- **Desktop only:** adapting the composition to mobile is part of the designer's job.
- **Color rule:** every palette guarantees at least one text/background pair that passes WCAG AA; the rest can be random.
- **"Wrong but readable":** layouts may be unconventional or non-ideal, but must still read as a composition.

Each catalog lists items with their typical slots or parameters, so Claude Code can turn them into weighted, seeded random choices. Layout comes first because its model shapes the rest of the schema; brand, tone, topics, color, type, shape and the competitive scan follow as their own sections.

## Layout 1 — Section pattern catalog

About 20 section types cover nearly every marketing and content page. Commercial block libraries organize their catalogs by these same categories ([Tailwind Plus](https://tailwindcss.com/plus/ui-blocks/marketing), [SaaSFrame](https://www.saasframe.io/patterns?097ee415_page=2), [React Bits Pro](https://pro.reactbits.dev/use-cases/landing-pages)). The generator should pick from this catalog, then randomize the variant and the slot arrangement inside each section.

### Slot roles

Every region inside a section gets exactly one role, so the wireframe reads as a page rather than abstract boxes:

- **heading** (h1 once per page, h2/h3 elsewhere) · **eyebrow** (small label above a heading) · **body** (paragraph lines)
- **media** (image, video, illustration) · **cta** (primary or secondary button) · **link**
- **list** (bullets, steps) · **card** (a container with its own sub-slots) · **stat** (big number + label)
- **quote** (testimonial text + attribution) · **logo** (logo strip item) · **form** (input fields + submit)
- **nav** (menu items) · **meta** (dates, tags, small print) · **decor** (shape, rule or whitespace with no content)

### Section types

| Section | Purpose | Typical slots | Variants worth randomizing |
| --- | --- | --- | --- |
| Navigation bar | Orientation | logo, nav, cta | logo left/center, split nav, hidden menu, vertical side rail |
| Hero | First impression, the page's main claim | eyebrow, heading (h1), body, cta ×1–2, media | centered, split, asymmetric, full-bleed media, type-only, media-first |
| Logo strip / social proof | Credibility | heading, logo ×4–8 | single row, grid, marquee |
| Feature grid | List capabilities | heading, card ×3–6 (icon, heading, body) | 2/3/4 columns, list with dividers, icon-left rows |
| Alternating features | Explain features in depth | heading, rows of media + body | zigzag, all-left, sticky media with scrolling text |
| Bento grid | Show many features with hierarchy | card ×4–7 of unequal size | 1 dominant card, 2 dominant, mixed spans |
| How it works / steps | Process | heading, list of steps ×3–5 | horizontal steps, vertical timeline, numbered cards |
| Stats band | Proof through numbers | stat ×3–4 | in a row, stats + quote, oversized single stat |
| Testimonials | Social proof | quote ×1–6 + attribution | single large quote, grid, masonry wall, carousel |
| Pricing | Choose a plan | heading, card ×2–4 (price, list, cta) | featured middle tier, comparison table, single plan |
| Comparison | Versus competitors or plans | heading, table | 2-column vs, feature matrix |
| Gallery / portfolio | Show work | media ×4–12 | uniform grid, masonry, single large + thumbnails, horizontal strip |
| Team / people | Humanize | card ×3–8 (media, name, role) | grid, list, featured founder |
| Timeline / history | Story over time | heading, list of dated items | vertical, horizontal, alternating sides |
| FAQ | Answer objections | heading, list of question + answer pairs | single column, two columns, grouped by topic |
| Content / article block | Long-form reading | heading, body, media, quote | manuscript column, column + sidebar, pull quotes |
| Blog or news cards | Recent content | heading, card ×3–6 (media, meta, heading) | grid, list, one featured + small |
| Contact / form | Capture a lead | heading, body, form | form only, split with info, map + form |
| CTA band | Final push | heading, body, cta | centered band, split, full-bleed color |
| Footer | Wayfinding, legal | logo, nav columns ×2–5, meta, form (newsletter) | minimal, fat footer, oversized wordmark |

Each section type should also carry tags (purpose, typical position, density), so Claude Code can weight choices by the page's goal from the brief.

## Layout 2 — Page-level compositions

A page is an ordered stack of sections, and most sites follow a few predictable orders. The generator should start from an archetype, then apply "break" operators so the result stops looking like the standard SaaS page. The order itself is a design choice: studio and portfolio pages, for example, put the work before the process, unlike SaaS pages ([skill-wiki: full landings](https://skill-wiki.github.io/atom/frontend-design/example-gallery-full-landings)).

### Archetypes

| Archetype | Typical section order | Fits briefs about |
| --- | --- | --- |
| Product / SaaS landing | nav → hero → logos → features → how it works → testimonials → pricing → FAQ → CTA → footer | software, apps, services |
| Portfolio / studio | nav → type-led intro → gallery → selected case → about → contact → footer | creatives, agencies, makers |
| Editorial / magazine | masthead → featured story → article cards → long-form block → newsletter → footer | publications, blogs, culture |
| Local business | nav → hero with key info → services → gallery → reviews → hours + map → contact → footer | restaurants, shops, clinics |
| Event / launch | hero with date → countdown or stats → lineup or agenda → venue → tickets → FAQ → footer | festivals, conferences, drops |
| Storytelling long-scroll | full-screen chapters ×4–8, each one claim + media → closing CTA | brands, causes, annual reports |
| E-commerce product | nav → product media + buy box → details → reviews → related products → footer | physical products |
| Single-screen / poster | one viewport, heading + media + one cta, no scroll | announcements, personal pages |

### Break operators

These turn an archetype into an unconventional page while keeping it readable. Each one can be applied with a probability:

- **Reorder:** move a late section early (pricing or testimonials as the second section).
- **Drop the hero:** start with a content block, gallery or oversized type instead.
- **Merge:** fuse two adjacent sections into one region (stats inside the hero, FAQ beside pricing).
- **Repeat with variation:** use the same section type twice with different variants.
- **Invert density:** a sparse page with one huge element per section, or a dense page with many small modules.
- **Swap the axis:** a horizontal band of sections, or a vertical side rail instead of a top nav.
- **Bleed and overlap:** let media cross section boundaries or overlap neighboring slots, the core of broken-grid layouts ([HubSpot](https://blog.hubspot.com/website/broken-grid-layouts), [Digital Thrive](https://www.digitalthriveai.com/en-us/resources/web-design/broken-grid-layouts/)).

The brief's goal should still constrain the result: a page meant to sell keeps a reachable CTA, however broken its order.

## Layout 3 — Grid systems and composition principles

The grid type and its parameters are the most useful things to randomize: they change the whole character of a page, and every option comes from established design practice rather than invented rules.

### Grid types

| Grid | What it is | Effect in a wireframe |
| --- | --- | --- |
| Manuscript | One main text block inside margins | Calm, reading-first, editorial |
| Column | Vertical columns of equal width; the most common web grid | Familiar, orderly |
| Asymmetric column | Columns of unequal width | Tension, editorial interest |
| Modular | Columns plus horizontal flowlines, forming equal modules | Dense, systematic, good for galleries and data |
| Hierarchical | Intuitive proportions built around the content's importance | Organic, one dominant element |
| Baseline | Horizontal lines that type sits on | Vertical rhythm (low value for a box wireframe) |

Definitions follow [Smashing Magazine](https://smashingmagazine.com/2017/12/building-better-ui-designs-layout-grids), [UX Collective](https://uxdesign.cc/the-anatomy-of-a-grid-c955d5355fae) and the [Wikipedia grid article](<https://en.wikipedia.org/wiki/Grid_(graphic_design)>). The reference book is Josef Müller-Brockmann's *Grid Systems in Graphic Design* (1961), which covers systems from 8 to 32 grid fields ([Draw Down](https://draw-down.com/products/grid-systems-in-graphic-design)).

### Parameters worth randomizing

- **Columns:** 1–16, with 12 as the web default; odd counts (5, 7, 9) produce less familiar layouts.
- **Column ratio:** equal, or asymmetric splits such as 1:2, 2:3, 1:1.618, 3:5.
- **Rows / flowlines:** none (column grid) or 2–8 per section (modular grid).
- **Gutter and margin size:** tight, regular or wide, relative to the page width.
- **Content width:** contained, wide or full-bleed per section.
- **Alignment axis:** left, centered or right; mixing axes between sections changes the rhythm.
- **Whitespace ratio:** how much of each section stays empty (a "decor" slot or plain padding).
- **Dominance:** how many elements are large; one dominant element gives a clear focal point.

### Principles that keep "wrong" readable

- **Gestalt grouping:** proximity is among the strongest grouping cues, strong enough to beat similarity of color or shape ([NN/g](https://www.nngroup.com/articles/gestalt-proximity/)). Common region (a shared container) also signals a group ([IxDF](https://ixdf.org/literature/topics/gestalt-principles)). Slots that belong together must sit together or share a card.
- **Scanning patterns:** NN/g names four text-scanning patterns, from least to most effective: F-pattern, spotted, layer-cake and commitment ([NN/g, 2019](https://nngroup.com/articles/text-scanning-patterns-eyetracking/)). F-scanning happens when text has no subheadings or bullets; layer-cake scanning follows clear headings. Zigzag scanning shows up on image-heavy pages.
- **Z-pattern:** simple pages are read left to right across the top, diagonally down, then across again ([Readymag](https://blog.readymag.com/post-grid-thinking/)). Useful for naming a composition, and for breaking it on purpose.
- **Hierarchy through size:** one clearly largest heading per section; the brief can ask for the hierarchy to be flipped as a twist, but the wireframe should still show which element is meant to lead.

Each spin could print its grid as a short label (for example "7-column asymmetric, 1:2, wide margins, left axis") under the wireframe, so the composition is named as well as drawn.

## Layout 4 — Guidelines and concerns for Claude Code

The biggest risk is not broken layouts but samey ones: a generator can produce thousands of mathematically unique pages that all look alike. Kate Compton calls this the "10,000 bowls of oatmeal" problem ([Rabii & Cook, 2023](https://ar5iv.labs.arxiv.org/html/2305.02131)). Variety has to come from choices a person can see at a glance, not from small random offsets.

### Suggested data model

- **Page** = archetype + grid + an ordered list of sections + break operators applied.
- **Section** = section type + variant + regions.
- **Region** = a rectangle on the section's grid, with one slot role.
- Generation and rendering stay separate: the generator outputs this structure as plain data, and a renderer draws it as an SVG wireframe. That keeps the generator testable and lets the brief show the same data as text.

### Approaches to evaluate (Claude Code's call)

| Approach | How it works | Strength | Risk |
| --- | --- | --- | --- |
| Template variants | Hand-made variants per section type, picked at random | Always readable | Low variety, the oatmeal problem |
| Grid placement | Random spans and offsets on a random column/row grid | Matches real design practice | Needs overlap and gap rules |
| Recursive subdivision (BSP) | Split a section's rectangle again and again, then assign roles to the leaves | Unusual, Mondrian-like results | Slivers and meaningless splits without limits |
| Optimization (GRIDS) | Integer programming on alignment, rectangularity and placement preferences ([Aalto, CHI 2020](https://userinterfaces.aalto.fi/grids)) | Research-grade quality | Far beyond v1 scope; useful only as a reference for quality criteria |

A mix of the first three, chosen per section, is likely enough for v1.

### Readability rules ("wrong but readable")

- Exactly one h1 per page, and one heading per section.
- At least one cta on the page when the brief's goal is to sell or capture leads.
- A minimum region size, so no slot becomes a sliver (exact values to be tuned while testing).
- A maximum split depth per section, so subdivision stops before it turns into noise.
- Slots that belong together (a card's media, heading and body) stay inside one region.
- Overlap is allowed only when the "bleed and overlap" operator is active, and never hides a heading or cta.

### Other concerns

- **Seeded randomness:** use a seedable PRNG, never `Math.random()`, so a seed or date always gives the same page and can be shared.
- **Perceptual variety over parameter variety:** check samples side by side; if 10 spins look alike, widen the big choices (archetype, grid, dominance) before adding small ones.
- **Desktop canvas only:** one fixed width, such as 1440 px, for every wireframe.
- **Labels on the wireframe:** print the slot role inside each box and the section name beside it; a box with no role reads as decoration.
- **Non-goals for v1:** no exported code, no responsive variants, no editing of the wireframe.

## Color — generated palettes with an AA guarantee

Palettes should be generated, not stored: pick a few random parameters, build the colors in OKLCH, assign roles, then check and fix contrast with the WCAG 2 formula. That gives endless palettes with no licensing issues and a hard accessibility floor.

### Why OKLCH

In OKLCH, two colors with the same L value look equally bright whatever their hue, which is what makes automated palette generation possible ([HackerNoon](https://hackernoon.com/why-hsl-is-broken-for-design-systems-and-how-oklch-fixes-it)). HSL fails this: the same HSL lightness on a yellow and a blue does not look equally bright ([Flavio Copes](https://flaviocopes.com/css-oklch-color-mix/)). Lightness, chroma and hue can be changed independently ([modern-css.com](https://modern-css.com/perceptually-uniform-colors-with-oklch/)), and `oklch()` has been Baseline Widely Available since May 2023 ([skills.sh](https://www.skills.sh/openaec-foundation/frontend-design-claude-skill-package/frontend-theming-color-palette-oklch)). Tailwind CSS v4 moved its whole default palette to OKLCH ([DEV](https://dev.to/okabrionz/universal-oklch-color-system-blueprint-one-base-color-design-tokens-3639)).

### Harmony rules (pick one per spin)

| Harmony | Hue relationship | Character |
| --- | --- | --- |
| Monochromatic | One hue, varied lightness and chroma | Unified, low contrast |
| Analogous | Adjacent hues | Calm, subtle variety |
| Complementary | Two opposite hues | Strong contrast and tension |
| Split-complementary | A base plus the two hues beside its complement | Energetic but more forgiving |
| Triadic | Three evenly spaced hues | Bold, balanced |
| Tetradic / square | Two complementary pairs | Rich; needs one dominant color |

Definitions follow [GCFGlobal](https://edu.gcfglobal.org/en/beginning-graphic-design/color/1) and [Wikipedia](https://Www.Wikipedia.org/wiki/Color_harmony). Tetradic schemes work best when one color dominates and the others act as accents ([GCFGlobal](https://edu.gcfglobal.org/en/beginning-graphic-design/color/1)). Classic wheels use painter's or HSL hue angles, so rotating OKLCH hue by the same degrees gives similar but not identical pairings; that difference is fine for a brief generator.

### Parameters worth randomizing

- **Harmony** (table above) and **base hue** (0–360).
- **Chroma level:** muted, balanced or vivid.
- **Theme:** light, dark or mid-tone background.
- **Neutral temperature:** warm, cool or pure grays.
- **Accent count:** 1–3 colors beyond the primary.

### Palette roles

Each palette outputs named roles rather than loose swatches: background, surface, text, muted text, primary, accent(s) and border. The wireframe and brief can then show exactly which color goes where.

### The AA guarantee

- Text on background must reach **4.5:1**; large text (18pt, or 14pt bold) needs **3:1** ([WebAIM](https://webaim.org/articles/contrast/)).
- UI parts such as borders, focus rings and icon buttons need **3:1** against adjacent colors (WCAG 2.2 SC 1.4.11, [Website Spec](https://specification.website/spec/accessibility/color-contrast/)).
- Use the **WCAG 2 contrast ratio**, not APCA. The WCAG 3 draft says its contrast algorithm is still to be determined ([Adrian Roselli, April 2026](https://adrianroselli.com/2026/04/wcag3-contrast-as-of-april-2026.html)). APCA was pulled from the WCAG 3 working draft in mid-2023 for lack of Working Group support ([Smashing Magazine](https://shop.smashingmagazine.com/2026/05/building-self-correcting-color-systems-contrast-color/)).
- **Fix, don't reject:** if the text/background pair fails, keep hue and chroma and move the text's L value until it passes. Rejecting and re-rolling would bias results toward easy palettes.
- Other pairs (accent on surface, decorative colors) stay random and are labeled with their actual ratio, so low contrast becomes visible information rather than a hidden bug.

### Concerns for Claude Code

- **Gamut:** high-chroma OKLCH values easily fall outside sRGB. Even `oklch(90% .2 80)` is outside Rec.2020 ([W3C CSSWG archive](https://lists.w3.org/Archives/Public/public-css-archive/2024Feb/0533.html)). Reduce chroma while keeping L and H until the color fits, which is the CSS Color 4 approach ([hexdocs: Color.Gamut](https://hexdocs.pm/color/Color.Gamut.md)). Plain per-channel clamping distorts saturated colors.
- **Contrast after mapping:** run the contrast check on the final, gamut-mapped sRGB values, never on the raw OKLCH input.
- **Scales are not linear:** linear steps in L do not give good 11-step tint scales ([HackerNoon](https://hackernoon.com/why-hsl-is-broken-for-design-systems-and-how-oklch-fixes-it)). v1 only needs a handful of roles, so a full scale is a non-goal.
- **Use a library:** a tested color library (such as Color.js, whose authors work on the CSS color specs) avoids hand-written conversion math.

## Typography — font pool, pairing strategies and type scales

The font pool should be a snapshot of Google Fonts metadata. Each spin picks a pairing strategy, two families that fit it, and a type scale ratio. All three are well documented, and the fonts are free to use.

### Font source and licensing

- The Google Fonts Developer API returns metadata for every family it serves as JSON, including styles and scripts (subsets), and can sort by alphabet, date added, number of styles, trend or popularity ([Google Fonts Developer API](https://developers.google.com/fonts/docs/developer%5Fapi)).
- It filters by category (`serif`, `sans-serif`, `monospace`, `display`, `handwriting`) and returns variable-font axes when asked with `capability=VF` ([Google Fonts Developer API](https://developers.google.com/fonts/docs/developer_api?csw=1)).
- All Google Fonts are open source and free, including for commercial use ([Google Fonts FAQ](https://developers.google.com/fonts/faq)). The most common license is the SIL Open Font License, and some fonts use the Apache or Ubuntu Font License ([Google Fonts FAQ](https://developers.google.com/fonts/faq?tid=12)).
- **Recommendation:** fetch the list once at build time and ship it as a static JSON file. The API needs a key, and a key in a client-side React app would be public.

### Pairing strategies (pick one per spin)

| Strategy | How it works | Character |
| --- | --- | --- |
| Single family | One family, contrast only through weight, size and case | Unified, minimal |
| Superfamily | Serif and sans versions of one family | Harmonious, systematic |
| Classification contrast | Serif heading with sans body, or the reverse | Classic, clear hierarchy |
| Display + neutral | An expressive display face for headings, a quiet sans or serif for body | Bold personality |
| Mono accent | Monospace for headings or labels, sans or serif for body | Technical, editorial |
| Same designer or foundry | Two families by the same designer | Subtle kinship |

Within a family or superfamily there is usually enough contrast to avoid a second typeface ([Google Fonts Knowledge](https://fonts.google.com/knowledge/choosing_type/pairing_typefaces_within_a_family_superfamily)). Similar x-heights help two fonts feel harmonious at the same size ([Google Fonts pairing guide](https://simplereally.github.io/aitoolsmith/articles/google-fonts-pairing-guide.html)). Too much contrast can distract readers, so key qualities should stay similar between the two fonts ([Elegant Themes](https://www.elegantthemes.com/blog/tips-tricks/font-pairing-principles)).

### Type scale ratios

A modular scale multiplies a base size by a fixed ratio to get each step ([skill-wiki](https://skill-wiki.github.io/atom/frontend-design/fact-type-scale-modular)). The common ratios, named after musical intervals ([Creative Market](https://creativemarket.com/blog/typographic-scale)):

| Ratio | Name | Feel |
| --- | --- | --- |
| 1.067 | Minor second | Very flat, dense UI |
| 1.125 | Major second | Quiet |
| 1.200 | Minor third | Moderate, good for interfaces |
| 1.250 | Major third | Clear levels |
| 1.333 | Perfect fourth | Distinct hierarchy |
| 1.414 | Augmented fourth | Dramatic, promotional |
| 1.500 | Perfect fifth | Strong contrast |
| 1.618 | Golden ratio | Very dramatic |

Feel descriptions for 1.2–1.414 follow [Cieden](https://cieden.com/book/sub-atomic/typography/different-type-scale-types). As an example, a 16 px base on a 1.25 scale gives a 48.8 px h1 and a 12.8 px caption ([Creative Market](https://creativemarket.com/blog/typographic-scale)).

### Parameters worth randomizing

- **Pairing strategy** (table above) and the **two families** that fit it.
- **Scale ratio** (table above).
- **Heading weight:** light, regular, bold or black.
- **Heading case:** sentence case, all caps or lowercase.
- **Tracking:** tight, normal or wide, for headings only.

### Concerns for Claude Code

- **No x-height in the API:** the metadata has no x-height or width values, so x-height matching would need a curated or computed field. For v1, matching by category is enough.
- **Body text readability:** limit body fonts to serif, sans-serif and monospace. Display and handwriting fonts go to headings only, unless a brief's twist says otherwise.
- **Popularity weighting:** a pure random pick from 1,400+ families mostly lands on obscure fonts. Weighting by popularity, with a small chance of a wildcard, keeps results usable while still surprising.
- **Preview loading:** load only the two families picked per spin, so the app stays fast.

## Brand personality and tone of voice

Personality works best as a combination of a few independent dimensions, not a list of hand-written "vibes": an archetype says *who* the brand is, and a tone profile says *how* it talks. With 12 archetypes, 81 tone profiles and 2 languages, that's 1,944 distinct personalities from a tiny dataset.

### Archetype (who the brand is)

The 12 brand archetypes come from Margaret Mark and Carol S. Pearson's *The Hero and the Outlaw* (2001), which adapted Carl Jung's archetypes to branding ([HubSpot](https://blog.hubspot.com/marketing/brand-archetypes)). Each one corresponds to a core human desire ([HubSpot](https://blog.hubspot.com/marketing/brand-archetypes)). Mark and Pearson group them into four categories: independence, belonging, stability and mastery ([UX Collective](https://uxdesign.cc/brand-archetypes-c09771774c1a)).

| Archetype | Core drive (short) |
| --- | --- |
| Innocent | Optimism, simplicity |
| Everyman | Belonging, being down to earth |
| Hero | Mastery, achievement |
| Outlaw | Liberation, disruption |
| Explorer | Freedom, discovery |
| Creator | Imagination, making things |
| Ruler | Control, stability |
| Magician | Transformation |
| Lover | Intimacy, pleasure |
| Caregiver | Service, protection |
| Jester | Fun, play |
| Sage | Knowledge, truth |

The list follows [G2](https://learn.g2.com/brand-archetypes); the short drives for Hero, Caregiver and Outlaw follow [HubSpot](https://blog.hubspot.com/marketing/brand-archetypes), and the rest are common summaries.

### Tone profile (how it talks)

NN/g defines four primary tone-of-voice dimensions, each a spectrum that copy can sit anywhere along ([NN/g](https://www.nngroup.com/articles/tone-of-voice-dimensions/?view=Schedule)):

- **Funny ↔ serious**
- **Formal ↔ casual**
- **Respectful ↔ irreverent**
- **Enthusiastic ↔ matter-of-fact**

A product's tone can be expressed as one point in that four-dimensional space ([NN/g](https://www.nngroup.com/articles/tone-of-voice-dimensions/?missing=undefined)). For the generator, three positions per spectrum (either end, or neutral) give 3⁴ = 81 profiles. NN/g also publishes a list of 37 tone words (such as authoritative, caring, cheerful, dry, edgy) for picking target words within a profile ([NN/g](https://www.nngroup.com/articles/tone-voice-words/)). One or two of those words can be drawn per spin as flavor.

### Aaker's brand personality (optional tag)

Jennifer Aaker's 1997 framework has five dimensions: Sincerity, Excitement, Competence, Sophistication and Ruggedness ([Aaker, 1997](https://gwern.net/doc/economics/1997-aaker.pdf)). Example traits: sincerity (honest, genuine, cheerful), excitement (daring, imaginative, up-to-date), competence (reliable, dependable, efficient), and sophistication (glamorous, charming, romantic) ([University of Reading](https://centaur.reading.ac.uk/88534/1/Brand%20personality_JPBM_prefinal_.pdf)). It overlaps with the archetypes, so I'd use it only as an optional secondary tag, not a third independent dimension.

### Language

English or Spanish copy, picked per spin. Worth knowing: personality dimensions are partly cultural. A Spain study found Sincerity, Excitement and Sophistication shared with the US, plus a Spain-only "Passion" dimension ([Aaker, Benet-Martínez & Garolera](https://is.muni.cz/el/econ/jaro2009/PHMAEU/um/culture_and_symbols_Spain.pdf)). A Spanish brief is a different brief, not just a translation.

### Concerns for Claude Code

- **Clashes are allowed but labeled:** a funny, irreverent hospital is a valid challenge. Tone that fights the topic should be flagged in the brief as a deliberate twist, not passed off as normal.
- **Context matters:** NN/g notes that an enthusiastic, irreverent error message may be out of character for a large traditional financial brand ([NN/g](https://www.nngroup.com/articles/tone-of-voice-dimensions/)). The brief can say which tone the topic would "normally" have, so you see what you're breaking.
- **The brief shows, not just names, the tone:** one sample sentence per spin (a headline or button label) makes the tone tangible. Templates per tone position can do this without AI, which stays a non-goal for v1.

## Topics and clients

Each brief needs a fictional client: an industry, a business within it, an audience, the site's goal and a name. Use an official industry taxonomy as the top level, so topics reach beyond the usual SaaS, café and portfolio, then hand-curate web-friendly niches under it.

### Industry (top level)

NAICS, the North American industry classification, divides the whole economy into 20 sectors ([US Census Bureau, 2022 NAICS Manual](https://www.census.gov/naics/reference_files_tools/2022_NAICS_Manual.pdf)). Its 2022 edition is the one in use in 2026 ([Crustdata](https://crustdata.com/tools/naics-code-lookup/naics)). The sectors range from agriculture and mining to retail, finance, arts and public administration, which pushes briefs into topics a designer rarely gets.

- **Use the 20 sectors as the top level**, each with 5–15 curated niches written in plain words (sector "Agriculture" → beekeeping co-op, urban vertical farm, flower grower).
- **Don't use the full code list:** 1,000+ six-digit codes contain items like specific mining operations that make poor briefs.

### Site goal

The goal is what lets you judge whether a "wrong" layout still works, so every brief needs exactly one primary goal:

| Goal | What success looks like | Fits archetype (Layout 2) |
| --- | --- | --- |
| Sell | A product gets bought | E-commerce product, Product landing |
| Generate leads | Visitors get in touch or book | Local business, Product landing |
| Showcase work | Visitors browse and remember the work | Portfolio / studio |
| Inform | Visitors find and understand content | Editorial, Storytelling |
| Support a cause | Visitors donate or join | Storytelling long-scroll |
| Sign up | Visitors create an account or subscribe | Product landing, Single-screen |
| Register for an event | Visitors get tickets or RSVP | Event / launch |

The list follows common site-type guides: portfolios present visual work ([IONOS](https://ionos.com/digitalguide/websites/website-creation/website-types)), landing pages drive lead generation or sales ([IONOS](https://www.ionos.ca/digitalguide/websites/website-creation/website-types)), and nonprofit sites showcase a mission and the causes it supports ([Squarespace](https://www.squarespace.com/blog/types-of-websites)). One site can combine several types, so types are best classified by purpose ([iTechGuides](https://www.itechguides.com/?p=397873)). The archetype column is my mapping, meant as default weights.

### Audience and scale

- **Audience:** who the site speaks to, built from two short picks, such as "first-time buyers" + "on mobile, in a hurry" or "specialists" + "comparing options".
- **Scale:** solo, local, national or global. A local bakery and a global bakery chain are different briefs.

### Fictional brand name

- Generate names from word parts (prefix, root, suffix lists, or two-word combos) plus a few name patterns, such as "\[Founder\] & Co.", "\[Noun\]\[Noun\]" or "The \[Adjective\] \[Noun\]".
- Pick the patterns from the archetype: a Ruler sounds different from a Jester.

### Concerns for Claude Code

- **Accidental real brands:** generated names will sometimes match real companies. Keep a small blocklist of well-known brands, and label every brief "fictional client" so a name is never presented as a real business.
- **Niche quality matters more than count:** 20 sectors × 10 good niches (200) beat 1,000 weak ones. This is the one dataset worth writing by hand.
- **Goal drives weights:** the goal should raise or lower the odds of archetypes and section types (Layouts 1–2), so briefs stay coherent before break operators shake them.

## Shape and visual language

Shape should be built from a few independent primitives (corners, borders, depth, motif, imagery, icons), not picked as a named trend. Named styles are useful too, but as a rare twist rather than the default, because they bundle every decision at once.

### What shapes communicate

- In consumer research, angular shapes mainly express competence and rounded shapes mainly express warmth ([Yao et al., Frontiers in Psychology, 2021](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2021.615647/epub)).
- Five experiments in the *Journal of Consumer Research* found that the mere circularity or angularity of a logo is enough to change how people judge a product or company ([APS](https://www.psychologicalscience.org/news/minds-business/the-shape-of-a-logo-has-a-powerful-impact-on-consumers120911.html)). A circular logo made a sports shoe seem comfortable; an angular one made it seem durable ([INSEAD Knowledge](https://knowledge.insead.edu/customers/how-your-logo-shapes-consumer-judgments-4330)).
- The effect weakens when a headline focuses on different product attributes ([PolyU](https://www.polyu.edu.hk/cpa/milestones/en/201709/research_innovation/business_management/logo_shape_impacts_perception_of_brand/index.html)), so shape is one signal among several, which is exactly how the brief combines it.

This gives a sourced default: a Caregiver or Innocent brand leans toward round shapes, a Ruler or Sage toward angular ones. A mismatch can be offered as a twist.

### Primitives worth randomizing

| Primitive | Options |
| --- | --- |
| Corner radius | Sharp (0) · subtle · round · pill · mixed (sharp containers, round buttons) |
| Border weight | None · hairline · regular · thick |
| Depth | Flat · soft shadow · hard offset shadow · layered |
| Shape motif | Geometric · organic blobs · lines and rules · grid dots · none |
| Imagery style | Photography · illustration · 3D render · abstract shapes · type only (no images) |
| Icon style | Outline · filled · duotone · hand-drawn · no icons |
| Texture | None · grain · paper · gradient mesh |

The wireframe can show radius, border weight and motif directly; imagery, icons and texture stay as text in the brief.

### Named styles (rare twist)

If the spin rolls a "style" twist, one named style overrides the primitives:

| Style | Defining traits |
| --- | --- |
| Neobrutalism | High contrast, blocky layouts, bold colors, thick borders, "unpolished" elements ([NN/g](https://www.nngroup.com/articles/neobrutalism/)) |
| Glassmorphism | Translucent components that create depth ([NN/g](https://www.nngroup.com/topic/web-trends/?page=1)) |
| Skeuomorphism | Interfaces imitating physical objects ([NN/g](https://www.nngroup.com/topic/web-trends/)) |
| Claymorphism | Inflated, clay-like parts, pastel colors, large radii, soft shading ([daisyUI trends](https://trends.daisyui.com/)) |
| Flat design | Simple, clear, bright; a reaction to skeuomorphism ([Webflow](https://webflow.com/blog/neumorphism)) |
| Swiss / International | Strict grid, sans-serif type, asymmetric layouts (see Layout 3) |

### Concerns for Claude Code

- **Style vs. the color rule:** translucent styles such as glassmorphism put text over variable backgrounds. The AA guarantee (Color section) must be checked against the worst case behind the text, not a flat background.
- **Trend imitation:** named styles push toward copying a look. Keeping them rare (for example, 1 spin in 10) protects the point of the project, which is your own compositions.
- **Coherence weights, not rules:** archetype-to-shape mappings should raise odds, never force a result, so contradicting combinations still appear sometimes.

## Competitive scan

Existing tools give you either a one-line prompt or a finished design to copy. In what I found, none combine a client, a brand personality, a generated palette, a type pairing and a procedural wireframe in one brief. That combination is Frontend Roulette's angle.

| Tool | What it gives you | Gap vs. Frontend Roulette |
| --- | --- | --- |
| [Sharpen](https://medium.com/theuxblog/5-million-ways-to-practice-design-497dc7ad329a) | One click, one design prompt; it started as a single-button page ([Sharpen blog](https://medium.com/sharpen-design/democratizing-design-education-with-sharpen-f50f06da91c4)) and grew to 9 new categories and over 11 million prompts ([Sharpen blog](https://medium.com/sharpen-design/overhauling-sharpens-categories-design-prompts-d87ee7d0c96a)) | Text only; no visual direction or layout |
| [Daily UI](https://uxplanet.org/daily-ui-makes-you-a-better-designer-sort-of-d87b603e5499) | A daily prompt by email for 100 weekdays | Same fixed list for everyone; prompts say what to design, not who it's for, why, or how it should feel ([LogRocket](https://blog.logrocket.com/?p=214499)) |
| [Frontend Mentor](https://www.frontendmentor.io/guides/challenge-brief-explained) | Finished designs (mobile and desktop), a style guide and a project brief ([Product Hunt](https://www.producthunt.com/products/frontend-mentor/alternatives)) | You build someone else's design; no composition work for you |
| GoodBrief, Briefz, Designercize | Random design-brief generators, listed as Sharpen alternatives ([Top Best Alternatives](https://www.topbestalternatives.com/sharpen-design-generator/), [ManyPixels](https://manypixels.co/blog/graphic-design/prompts)) | Not checked in depth; described as text briefs |

### Worth borrowing

- **From Sharpen:** the one-button interaction, and categories you can filter by.
- **From Daily UI:** a numbered streak ("Day 12"), which turns practice into a habit.
- **From Frontend Mentor:** splitting each brief into required and bonus features, as its briefs do ([Frontend Mentor](https://www.frontendmentor.io/guides/challenge-brief-explained)). That maps well onto the brief's twist and time box.

### Watch out for

- **The Daily UI critique applies to you too:** a brief that only names the task produces generic work. The client, goal and tone fields exist precisely to fill that gap, so they shouldn't be optional in v1.
- **Unverified claim:** I did not open every competitor's site, so "no one generates wireframes" holds for what these sources describe, not as a proven market gap. It doesn't matter much for a personal training tool, but avoid stating it as fact if you later present the project publicly.

## Sources

### Layout

- [Text Scanning Patterns: Eyetracking Evidence](https://nngroup.com/articles/text-scanning-patterns-eyetracking/) — NN/g, Kara Pernice, 2019
- [Proximity Principle in Visual Design](https://www.nngroup.com/articles/gestalt-proximity/) — NN/g
- [The Gestalt Principles](https://ixdf.org/literature/topics/gestalt-principles) — Interaction Design Foundation
- [GRIDS: Interactive Layout Design with Integer Programming](https://userinterfaces.aalto.fi/grids) — Dayama, Todi, Saarelainen, Oulasvirta, CHI 2020
- [Why Oatmeal is Cheap: Kolmogorov Complexity and Procedural Generation](https://ar5iv.labs.arxiv.org/html/2305.02131) — Rabii & Cook, 2023
- [Building Better UI Designs With Layout Grids](https://smashingmagazine.com/2017/12/building-better-ui-designs-layout-grids) — Smashing Magazine
- [The Anatomy of a Grid](https://uxdesign.cc/the-anatomy-of-a-grid-c955d5355fae) — UX Collective
- [Grid (graphic design)](<https://en.wikipedia.org/wiki/Grid_(graphic_design)>) — Wikipedia
- [Grid Systems in Graphic Design](https://draw-down.com/products/grid-systems-in-graphic-design) — Josef Müller-Brockmann (book listing)
- [Are grids dead? Post-grid thinking](https://blog.readymag.com/post-grid-thinking/) — Readymag
- [An Introduction to Broken Grid Layouts](https://blog.hubspot.com/website/broken-grid-layouts) — HubSpot
- [Broken Grid Layouts](https://www.digitalthriveai.com/en-us/resources/web-design/broken-grid-layouts/) — Digital Thrive
- [Tailwind Plus marketing blocks](https://tailwindcss.com/plus/ui-blocks/marketing), [SaaSFrame patterns](https://www.saasframe.io/patterns?097ee415_page=2), [React Bits Pro landing sections](https://pro.reactbits.dev/use-cases/landing-pages) — section taxonomies used by commercial block libraries
- [Gallery: full landings](https://skill-wiki.github.io/atom/frontend-design/example-gallery-full-landings) — skill-wiki

### Color

- [Contrast and Color Accessibility](https://webaim.org/articles/contrast/) — WebAIM
- [Color contrast spec](https://specification.website/spec/accessibility/color-contrast/) — Website Spec (WCAG 2.2 thresholds)
- [WCAG3 Contrast as of April 2026](https://adrianroselli.com/2026/04/wcag3-contrast-as-of-april-2026.html) — Adrian Roselli
- [Building Self-Correcting Color Systems With contrast-color()](https://shop.smashingmagazine.com/2026/05/building-self-correcting-color-systems-contrast-color/) — Smashing Magazine, May 2026
- [Why HSL is broken for design systems](https://hackernoon.com/why-hsl-is-broken-for-design-systems-and-how-oklch-fixes-it) — HackerNoon
- [Modern CSS colors: oklch() and color-mix()](https://flaviocopes.com/css-oklch-color-mix/) — Flavio Copes
- [Perceptually uniform colors with oklch](https://modern-css.com/perceptually-uniform-colors-with-oklch/) — modern-css.com
- [Frontend theming color palette OKLCH](https://www.skills.sh/openaec-foundation/frontend-design-claude-skill-package/frontend-theming-color-palette-oklch) — skills.sh
- [Universal OKLCH color system blueprint](https://dev.to/okabrionz/universal-oklch-color-system-blueprint-one-base-color-design-tokens-3639) — DEV
- [Color.Gamut](https://hexdocs.pm/color/Color.Gamut.md) — hexdocs (CSS Color 4 gamut mapping)
- [CSSWG discussion on OKLCH gamut](https://lists.w3.org/Archives/Public/public-css-archive/2024Feb/0533.html) — W3C mailing list archive
- [Beginning Graphic Design: Color](https://edu.gcfglobal.org/en/beginning-graphic-design/color/1) — GCFGlobal
- [Harmony (color)](https://Www.Wikipedia.org/wiki/Color_harmony) — Wikipedia

### Typography

- [Google Fonts Developer API](https://developers.google.com/fonts/docs/developer%5Fapi) and [API URL reference](https://developers.google.com/fonts/docs/developer_api?csw=1) — Google
- [Google Fonts FAQ](https://developers.google.com/fonts/faq) — Google (licensing)
- [Pairing typefaces within a family & superfamily](https://fonts.google.com/knowledge/choosing_type/pairing_typefaces_within_a_family_superfamily) — Google Fonts Knowledge
- [Google Fonts Pairing Guide](https://simplereally.github.io/aitoolsmith/articles/google-fonts-pairing-guide.html)
- [Font Pairing in Web Design: 7 Key Principles](https://www.elegantthemes.com/blog/tips-tricks/font-pairing-principles) — Elegant Themes
- [Type Scale Modular](https://skill-wiki.github.io/atom/frontend-design/fact-type-scale-modular) — skill-wiki
- [Typographic scale](https://creativemarket.com/blog/typographic-scale) — Creative Market
- [Different type scale types](https://cieden.com/book/sub-atomic/typography/different-type-scale-types) — Cieden

### Brand and tone

- [The Four Dimensions of Tone of Voice](https://www.nngroup.com/articles/tone-of-voice-dimensions/) and [Tone-of-voice words](https://www.nngroup.com/articles/tone-voice-words/) — NN/g
- [Dimensions of Brand Personality](https://gwern.net/doc/economics/1997-aaker.pdf) — Jennifer Aaker, 1997
- [Brand personality dimensions review](https://centaur.reading.ac.uk/88534/1/Brand%20personality_JPBM_prefinal_.pdf) — University of Reading
- [Consumption symbols as carriers of culture (Japan, Spain)](https://is.muni.cz/el/econ/jaro2009/PHMAEU/um/culture_and_symbols_Spain.pdf) — Aaker, Benet-Martínez & Garolera
- [Brand archetypes](https://blog.hubspot.com/marketing/brand-archetypes) — HubSpot · [The Power of Brand Archetypes](https://uxdesign.cc/brand-archetypes-c09771774c1a) — UX Collective · [12 Brand Archetypes](https://learn.g2.com/brand-archetypes) — G2

### Topics and clients

- [2022 NAICS Manual](https://www.census.gov/naics/reference_files_tools/2022_NAICS_Manual.pdf) — US Census Bureau
- [All NAICS codes](https://crustdata.com/tools/naics-code-lookup/naics) — Crustdata
- [Website types](https://ionos.com/digitalguide/websites/website-creation/website-types) — IONOS · [Types of websites](https://www.squarespace.com/blog/types-of-websites) — Squarespace · [Website types by purpose](https://www.itechguides.com/?p=397873) — iTechGuides

### Shape

- [Shape–Trait Consistency](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2021.615647/epub) — Yao et al., Frontiers in Psychology, 2021
- [The Shape of a Logo Has a Powerful Impact on Consumers](https://www.psychologicalscience.org/news/minds-business/the-shape-of-a-logo-has-a-powerful-impact-on-consumers120911.html) — APS · [How Your Logo Shapes Consumer Judgments](https://knowledge.insead.edu/customers/how-your-logo-shapes-consumer-judgments-4330) — INSEAD · [Logo shape impacts perception of brand](https://www.polyu.edu.hk/cpa/milestones/en/201709/research_innovation/business_management/logo_shape_impacts_perception_of_brand/index.html) — PolyU
- [Neobrutalism](https://www.nngroup.com/articles/neobrutalism/) and [web trends](https://www.nngroup.com/topic/web-trends/) — NN/g · [UI design trends](https://trends.daisyui.com/) — daisyUI · [Neumorphism](https://webflow.com/blog/neumorphism) — Webflow

### Competitive scan

- [5 million ways to practice design](https://medium.com/theuxblog/5-million-ways-to-practice-design-497dc7ad329a), [Democratizing design education](https://medium.com/sharpen-design/democratizing-design-education-with-sharpen-f50f06da91c4), [Overhauling Sharpen's categories](https://medium.com/sharpen-design/overhauling-sharpens-categories-design-prompts-d87ee7d0c96a) — Sharpen
- [Daily UI Makes You a Better Designer (Sort Of)](https://uxplanet.org/daily-ui-makes-you-a-better-designer-sort-of-d87b603e5499) — UX Planet · [Daily UI critique](https://blog.logrocket.com/?p=214499) — LogRocket
- [The Challenge Brief Explained](https://www.frontendmentor.io/guides/challenge-brief-explained) — Frontend Mentor · [Frontend Mentor on Product Hunt](https://www.producthunt.com/products/frontend-mentor/alternatives)
- [Sharpen alternatives](https://www.topbestalternatives.com/sharpen-design-generator/) — Top Best Alternatives · [Design prompts](https://manypixels.co/blog/graphic-design/prompts) — ManyPixels
