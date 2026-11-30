/**
 * Types for the Brief (generator output) and the Data it is generated from.
 * Text dimensions (M1), palette and type (M2), shape and layout (M3). They read `twist.overrides`.
 */

// ---------- Brief ----------

/** Each value: -1 = first label, 0 = neutral, 1 = second label. */
export type ToneValue = -1 | 0 | 1

/** The four NN/g tone-of-voice spectrums. */
export interface Tone {
  /** -1 funny, 1 serious */
  funnySerious: ToneValue
  /** -1 formal, 1 casual */
  formalCasual: ToneValue
  /** -1 respectful, 1 irreverent */
  respectfulIrreverent: ToneValue
  /** -1 enthusiastic, 1 matter-of-fact */
  enthusiasticMatterOfFact: ToneValue
}

export type ToneDimension = keyof Tone

export interface Labeled {
  id: string
  label: string
}

export interface TimeBox extends Labeled {
  minutes: number
  /** Cap on page sections for the wireframe; the rest are "stretch". */
  maxSections: number
}

/** Constraints a twist puts on other dimensions, with the named style already rolled. */
export interface ResolvedOverrides {
  'palette.theme'?: 'dark' | 'light' | 'mid'
  'palette.accentCount'?: number
  'palette.harmony'?: 'monochromatic'
  'type.strategy'?: 'single'
  'type.headingCase'?: 'upper'
  'shape.radius'?: 'sharp'
  'shape.imagery'?: 'type-only'
  /** Id of a named style (the "roll" in the data file is resolved here). */
  'shape.namedStyle'?: string
  'layout.axis'?: 'center'
  'layout.archetype'?: 'single-screen'
}

export interface Twist extends Labeled {
  tip: string
  overrides: ResolvedOverrides
}

export interface Personality {
  archetype: Labeled & { drive: string }
  tone: Tone
  /** 1-2 NN/g tone words that fit the tone profile. */
  toneWords: string[]
}

export interface Client {
  sector: Labeled
  niche: string
  scale: string
  audience: string
  /** Fictional. Always presented as such. */
  name: string
}

/** Derived from other dimensions, never locked. */
export interface Voice {
  /** The tone the sector would normally use. */
  usualTone: Tone
  /** True when the chosen tone fights the sector's usual tone. */
  toneClash: boolean
  /** One template-based headline that shows the tone. */
  sampleLine: string
}

// ---------- Palette ----------

export type Harmony =
  | 'monochromatic'
  | 'analogous'
  | 'complementary'
  | 'split-complementary'
  | 'triadic'
  | 'tetradic'
export type ChromaLevel = 'muted' | 'balanced' | 'vivid'
export type PaletteTheme = 'light' | 'dark' | 'mid'
export type NeutralTemp = 'warm' | 'cool' | 'pure'
export type PaletteRole =
  | 'background'
  | 'surface'
  | 'text'
  | 'mutedText'
  | 'primary'
  | 'accent'
  | 'accent2'
  | 'accent3'
  | 'border'

export interface Oklch {
  l: number
  c: number
  h: number
}

/** A final, gamut-mapped sRGB color. `oklch` and `css` are read back from the hex. */
export interface PaletteColor {
  role: PaletteRole
  hex: string
  oklch: Oklch
  css: string
}

/** WCAG 2 contrast of a role pair, measured on the final sRGB values. */
export interface ContrastPair {
  foreground: PaletteRole
  background: PaletteRole
  ratio: number
  /** Passes 4.5:1 (AA for normal text). */
  aa: boolean
  /** Passes 3:1 (AA for large text and UI parts). */
  large: boolean
}

export interface Palette {
  harmony: Harmony
  baseHue: number
  chroma: ChromaLevel
  theme: PaletteTheme
  neutral: NeutralTemp
  accentCount: number
  roles: PaletteColor[]
  contrast: ContrastPair[]
}

// ---------- Typography ----------

export type FontCategory = 'serif' | 'sans-serif' | 'monospace' | 'display' | 'handwriting'
export type TypeStrategy = 'single' | 'classification-contrast' | 'display-neutral' | 'mono-accent'
export type HeadingCase = 'sentence' | 'upper' | 'lower'
export type Tracking = 'tight' | 'normal' | 'wide'

export interface FontFamily {
  family: string
  category: FontCategory
  /** 1 = most popular on Google Fonts. */
  rank: number
  /** Available upright weights. */
  weights: number[]
}

export interface TypeChoice {
  strategy: TypeStrategy
  headingFamily: string
  headingCategory: FontCategory
  bodyFamily: string
  bodyCategory: FontCategory
  scaleRatio: number
  /** Real weight the heading uses (snapped to what the family has). */
  headingWeight: number
  headingCase: HeadingCase
  tracking: Tracking
  /** Weights to request for each family, so the CSS URL never asks for one that does not exist. */
  load: { family: string; weights: number[] }[]
}

// ---------- Shape ----------

export type Radius = 'sharp' | 'subtle' | 'round' | 'pill' | 'mixed'
export type BorderWeight = 'none' | 'hairline' | 'regular' | 'thick'
export type Depth = 'flat' | 'soft' | 'hard-offset' | 'layered'
export type Motif = 'geometric' | 'organic' | 'lines' | 'dots' | 'none'
export type Imagery = 'photography' | 'illustration' | '3d-render' | 'abstract' | 'type-only'
export type IconStyle = 'outline' | 'filled' | 'duotone' | 'hand-drawn' | 'none'
export type Texture = 'none' | 'grain' | 'paper' | 'mesh'

export interface ShapePrimitives {
  radius: Radius
  border: BorderWeight
  depth: Depth
  motif: Motif
  imagery: Imagery
  icons: IconStyle
  texture: Texture
}

export interface ShapeChoice extends ShapePrimitives {
  /** Set when a "named visual style" twist replaced the primitives. */
  namedStyle?: { id: string; name: string; traits: string }
}

// ---------- Layout (the procedural wireframe) ----------

export type SlotRole =
  | 'heading'
  | 'eyebrow'
  | 'body'
  | 'media'
  | 'cta'
  | 'link'
  | 'list'
  | 'card'
  | 'stat'
  | 'quote'
  | 'logo'
  | 'form'
  | 'nav'
  | 'meta'
  | 'decor'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface Region {
  role: SlotRole
  /** Absolute position on the page canvas. */
  rect: Rect
  /** h1 on the page's lead section, h2 elsewhere. Only on headings. */
  level?: 1 | 2
  /** Extra hint printed with the role, such as "table" or "map". */
  note?: string
}

export interface LayoutSection {
  type: string
  /** Display name, such as "Hero". */
  name: string
  variant: string
  /** Full-width band this section occupies. */
  rect: Rect
  regions: Region[]
  /** Beyond what the time box allows; build only if time is left. */
  stretch: boolean
  /** Added by the generator to keep a reachable CTA. */
  added?: boolean
}

export type GridType = 'manuscript' | 'column' | 'asymmetric' | 'modular' | 'hierarchical'
export type Spacing = 'tight' | 'regular' | 'wide'
export type Axis = 'left' | 'center' | 'right'
export type Density = 'sparse' | 'normal' | 'dense'

export interface GridSpec {
  type: GridType
  columns: number
  /** Column weights; equal columns have all 1s. */
  ratio: [number, number] | null
  rows: number
  gutter: Spacing
  margin: Spacing
  axis: Axis
  /** Final column widths in px. */
  tracks: number[]
}

/** Everything needed to regenerate a layout exactly, so a layout lock stays tiny in the URL. */
export interface LayoutRecipe {
  seed: string
  goal: Labeled
  timeBox: TimeBox
  overrides: ResolvedOverrides
}

export interface Layout {
  /** The time box this layout was generated for (its stretch flags depend on it). */
  timeBox: TimeBox
  recipe: LayoutRecipe
  archetype: { id: string; label: string }
  grid: GridSpec
  /** Short human label, e.g. "7-column asymmetric, 1:2, wide margins, left axis". */
  gridLabel: string
  density: Density
  breakOperators: string[]
  width: number
  height: number
  sections: LayoutSection[]
}

/** Dimensions that can be locked, in generation order. */
export const DIMENSIONS = [
  'twist',
  'timeBox',
  'goal',
  'personality',
  'client',
  'palette',
  'type',
  'shape',
  'layout',
] as const
export type Dimension = (typeof DIMENSIONS)[number]

export interface Brief {
  seed: string
  dataVersion: string
  /** Which dimensions were locked (their values live in the URL). */
  locked: Dimension[]
  twist: Twist
  timeBox: TimeBox
  goal: Labeled
  personality: Personality
  client: Client
  voice: Voice
  palette: Palette
  type: TypeChoice
  shape: ShapeChoice
  layout: Layout
}

/** Resolved values to hold fixed while the rest is re-rolled. */
export type Locks = {
  twist?: Twist
  timeBox?: TimeBox
  goal?: Labeled
  personality?: Personality
  client?: Client
  palette?: Palette
  type?: TypeChoice
  shape?: ShapeChoice
  /** Either a full layout, or just its recipe (what the URL carries). */
  layout?: Layout | { recipe: LayoutRecipe }
}

// ---------- Data ----------

export interface Weighted {
  /** Relative odds; defaults to 1. */
  weight?: number
}

export interface TwistDef extends Labeled, Weighted {
  tip: string
  /** Raw overrides; `"shape.namedStyle": "roll"` means pick one named style. */
  overrides: Record<string, string | number>
}

export interface NamedStyle {
  id: string
  name: string
  traits: string
  primitives: Partial<ShapePrimitives>
}

export interface TimeBoxDef extends TimeBox, Weighted {}

export interface ArchetypeDef extends Labeled {
  drive: string
  /** 1 leans round, -1 leans angular, 0 neutral (shape odds, from the research). */
  roundness: -1 | 0 | 1
  /** Multipliers on name-pattern weights, by pattern id. */
  namePatternWeights?: Record<string, number>
}

export interface ToneWordDef {
  word: string
  /** Tone positions this word fits. Omitted dimensions mean "any". */
  fits: Partial<Tone>
}

export interface NamePatternDef extends Weighted {
  id: string
  /** Tokens like `{adjective}` are filled from `names.parts`. */
  template: string
}

export interface SectorDef extends Labeled {
  usualTone: Tone
  niches: string[]
}

export interface Data {
  version: string
  twists: TwistDef[]
  namedStyles: NamedStyle[]
  /** Google Fonts snapshot, most popular first. */
  fonts: FontFamily[]
  layout: LayoutData
  timeBoxes: TimeBoxDef[]
  goals: Labeled[]
  archetypes: ArchetypeDef[]
  toneWords: ToneWordDef[]
  sectors: SectorDef[]
  scales: string[]
  audiences: { who: string[]; context: string[] }
  names: {
    patterns: NamePatternDef[]
    parts: Record<string, string[]>
    /** Lowercase real brands to never produce. */
    blocklist: string[]
  }
  /**
   * Sample headline templates keyed by tone dimension, then by "-1" / "1",
   * plus "neutral". Placeholders: {name}, {niche}, {goal}.
   */
  sampleLines: {
    neutral: string[]
  } & Record<ToneDimension, { '-1': string[]; '1': string[] }>
}

// ---------- Layout data ----------

export interface SectionDef {
  id: string
  label: string
  /** Whether the section carries a heading (nav and footer do not). */
  heading: boolean
  variants: string[]
}

export interface PageArchetypeDef {
  id: string
  label: string
  /** Odds for goals not listed in goalWeights. Defaults to 1. */
  base?: number
  /** Odds multipliers by goal id. */
  goalWeights: Record<string, number>
  tall?: boolean
  /** Ordered [sectionId, variant?]. A list of variants means "pick one of these". */
  sections: [string, (string | string[])?][]
}

export interface LayoutData {
  grid: {
    types: { id: GridType; weight: number }[]
    columns: number[]
    ratios: [number, number][]
  }
  /** Probability of each break operator. */
  operators: Record<string, number>
  pageArchetypes: PageArchetypeDef[]
  /** Extra sections a goal makes more likely, by goal id. */
  goalExtras: Record<string, string[]>
  /** Goals that need at least one CTA. */
  ctaGoals: string[]
  sections: SectionDef[]
}
