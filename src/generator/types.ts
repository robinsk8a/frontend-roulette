/**
 * Types for the Brief (generator output) and the Data it is generated from.
 * Text dimensions (M1), palette and type (M2) exist so far. Shape and layout
 * join later and will read `twist.overrides`.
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

/** Dimensions that can be locked, in generation order. */
export const DIMENSIONS = ['twist', 'timeBox', 'goal', 'personality', 'client', 'palette', 'type'] as const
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
}

export interface TimeBoxDef extends TimeBox, Weighted {}

export interface ArchetypeDef extends Labeled {
  drive: string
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
