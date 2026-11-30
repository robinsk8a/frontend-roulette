import { formatHex, oklch as toOklch, parse, toGamut, wcagContrast } from 'culori'
import type { Rng } from '../lib/prng'
import type {
  ChromaLevel,
  ContrastPair,
  Harmony,
  NeutralTemp,
  Oklch,
  Palette,
  PaletteColor,
  PaletteRole,
  PaletteTheme,
  ResolvedOverrides,
} from './types'

/**
 * Palette generation (F3), in the order the requirements fix:
 * harmony -> dominant color (base hue) -> remaining colors from that harmony.
 * Colors are built in OKLCH, mapped into sRGB by reducing chroma (lightness and
 * hue kept), then the text/background pair is made to pass WCAG AA by moving the
 * text's lightness. The palette is never re-rolled for contrast.
 */

const HARMONIES: readonly Harmony[] = [
  'monochromatic',
  'analogous',
  'complementary',
  'split-complementary',
  'triadic',
  'tetradic',
]
const CHROMA_LEVELS: readonly ChromaLevel[] = ['muted', 'balanced', 'vivid']
const THEMES: readonly PaletteTheme[] = ['light', 'dark', 'mid']
const THEME_WEIGHTS = [0.45, 0.4, 0.15]
const NEUTRALS: readonly NeutralTemp[] = ['warm', 'cool', 'pure']

/** Hue offsets from the base hue for accents 1-3. */
const HARMONY_OFFSETS: Record<Harmony, readonly number[]> = {
  monochromatic: [0, 8, -8],
  analogous: [30, -30, 60],
  complementary: [180, 180, 180],
  'split-complementary': [150, 210, 180],
  triadic: [120, 240, 120],
  tetradic: [90, 180, 270],
}

const CHROMA: Record<ChromaLevel, number> = { muted: 0.06, balanced: 0.12, vivid: 0.2 }

interface LightnessPlan {
  background: number
  surface: number
  text: number
  mutedText: number
  border: number
  primary: number
  accents: readonly number[]
}

const PLANS: Record<PaletteTheme, LightnessPlan> = {
  light: { background: 0.975, surface: 0.995, text: 0.25, mutedText: 0.45, border: 0.62, primary: 0.5, accents: [0.6, 0.68, 0.55] },
  dark: { background: 0.2, surface: 0.26, text: 0.94, mutedText: 0.76, border: 0.5, primary: 0.72, accents: [0.78, 0.68, 0.84] },
  mid: { background: 0.66, surface: 0.72, text: 0.18, mutedText: 0.3, border: 0.5, primary: 0.38, accents: [0.9, 0.3, 0.95] },
}

const AA = 4.5
const LARGE = 3

const toSrgb = toGamut('rgb', 'oklch')

const round = (n: number, digits: number) => Number(n.toFixed(digits))
const wrapHue = (h: number) => ((h % 360) + 360) % 360

/** Build one color: gamut-map the OKLCH request into sRGB, then read the real values back. */
function makeColor(role: PaletteRole, l: number, c: number, h: number): PaletteColor {
  const mapped = toSrgb({ mode: 'oklch', l: Math.min(1, Math.max(0, l)), c, h: wrapHue(h) })
  const hex = formatHex(mapped)
  const back = toOklch(parse(hex))
  const oklch: Oklch = {
    l: round(back?.l ?? 0, 4),
    c: round(back?.c ?? 0, 4),
    h: round(back?.h ?? 0, 1),
  }
  return {
    role,
    hex,
    oklch,
    css: `oklch(${round(oklch.l * 100, 1)}% ${round(oklch.c, 3)} ${oklch.h})`,
  }
}

export function contrastRatio(a: string, b: string): number {
  return round(wcagContrast(a, b), 2)
}

function pair(roles: PaletteColor[], foreground: PaletteRole, background: PaletteRole): ContrastPair {
  const fg = roles.find((r) => r.role === foreground)
  const bg = roles.find((r) => r.role === background)
  if (!fg || !bg) throw new Error(`Missing role for contrast: ${foreground}/${background}`)
  const ratio = contrastRatio(fg.hex, bg.hex)
  return { foreground, background, ratio, aa: ratio >= AA, large: ratio >= LARGE }
}

/** Contrast pairs shown next to the swatches. */
export function contrastPairs(roles: PaletteColor[]): ContrastPair[] {
  const accents = roles.filter((r) => r.role.startsWith('accent')).map((r) => r.role)
  return [
    pair(roles, 'text', 'background'),
    pair(roles, 'text', 'surface'),
    pair(roles, 'mutedText', 'background'),
    pair(roles, 'primary', 'background'),
    ...accents.map((a) => pair(roles, a, 'background')),
    pair(roles, 'border', 'background'),
  ]
}

export function genPalette(rng: Rng, overrides: ResolvedOverrides): Palette {
  // Always draw in the same order, even when a twist overrides a value,
  // so an override never shifts the other choices.
  const drawnHarmony = rng.pick(HARMONIES)
  const baseHue = rng.int(360)
  const chroma = rng.pick(CHROMA_LEVELS)
  const drawnTheme = rng.weighted(THEMES, THEME_WEIGHTS)
  const neutral = rng.pick(NEUTRALS)
  const drawnAccentCount = 1 + rng.int(3)

  const harmony = overrides['palette.harmony'] ?? drawnHarmony
  const theme = overrides['palette.theme'] ?? drawnTheme
  const accentCount = Math.min(3, Math.max(0, overrides['palette.accentCount'] ?? drawnAccentCount))

  const plan = PLANS[theme]
  const c = CHROMA[chroma]

  // Neutrals: tinted with the base hue in a monochromatic palette, otherwise by temperature.
  const neutralHue = harmony === 'monochromatic' ? baseHue : neutral === 'warm' ? 70 : 255
  const neutralChroma = harmony === 'monochromatic' ? 0.025 : neutral === 'pure' ? 0 : 0.014

  const background = makeColor('background', plan.background, neutralChroma, neutralHue)
  let text = makeColor('text', plan.text, neutralChroma, neutralHue)

  // The AA guarantee: keep hue and chroma, move lightness away from the background until 4.5:1.
  const direction = plan.background >= 0.5 ? -1 : 1
  for (let l = plan.text, i = 0; contrastRatio(text.hex, background.hex) < AA && i < 100; i++) {
    l += direction * 0.01
    text = makeColor('text', l, neutralChroma, neutralHue)
  }

  const roles: PaletteColor[] = [
    background,
    makeColor('surface', plan.surface, neutralChroma, neutralHue),
    text,
    makeColor('mutedText', plan.mutedText, neutralChroma, neutralHue),
    makeColor('primary', plan.primary, c, baseHue),
  ]
  const accentRoles: PaletteRole[] = ['accent', 'accent2', 'accent3']
  const accentChromaScale = [1, 0.85, 0.9]
  for (let i = 0; i < accentCount; i++) {
    roles.push(
      makeColor(accentRoles[i], plan.accents[i], c * accentChromaScale[i], baseHue + HARMONY_OFFSETS[harmony][i]),
    )
  }
  roles.push(makeColor('border', plan.border, neutralChroma, neutralHue))

  return { harmony, baseHue, chroma, theme, neutral, accentCount, roles, contrast: contrastPairs(roles) }
}
