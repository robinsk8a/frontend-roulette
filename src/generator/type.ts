import type { Rng } from '../lib/prng'
import type {
  FontCategory,
  FontFamily,
  HeadingCase,
  ResolvedOverrides,
  Tracking,
  TypeChoice,
  TypeStrategy,
} from './types'

/**
 * Typography (F4): a pairing strategy, two families that fit it, a scale ratio
 * and heading style. Fonts come from the Google Fonts snapshot; picks are
 * weighted by popularity with a small wildcard chance.
 */

const STRATEGIES: readonly TypeStrategy[] = ['single', 'classification-contrast', 'display-neutral', 'mono-accent']
const STRATEGY_WEIGHTS = [1, 3, 2.5, 1.5]

/** Body text only uses these; display and handwriting are for headings. */
export const BODY_CATEGORIES: readonly FontCategory[] = ['serif', 'sans-serif', 'monospace']

export const SCALE_RATIOS = [1.067, 1.125, 1.2, 1.25, 1.333, 1.414, 1.5, 1.618] as const
export const SCALE_NAMES: Record<number, string> = {
  1.067: 'minor second',
  1.125: 'major second',
  1.2: 'minor third',
  1.25: 'major third',
  1.333: 'perfect fourth',
  1.414: 'augmented fourth',
  1.5: 'perfect fifth',
  1.618: 'golden ratio',
}
const RATIO_WEIGHTS = [0.5, 1, 1.5, 2, 2, 1.2, 1, 0.7]

const HEADING_WEIGHTS = [300, 400, 700, 900] as const
const CASES: readonly HeadingCase[] = ['sentence', 'upper', 'lower']
const CASE_WEIGHTS = [4, 1.5, 1]
const TRACKINGS: readonly Tracking[] = ['tight', 'normal', 'wide']

const WILDCARD_CHANCE = 0.1

/** Closest available weight; ties go to the heavier one. */
export function snapWeight(available: readonly number[], wanted: number): number {
  return available.reduce((best, w) => {
    const d = Math.abs(w - wanted)
    const bd = Math.abs(best - wanted)
    return d < bd || (d === bd && w > best) ? w : best
  })
}

/** Popular families win most picks; now and then a uniform pick from the whole pool surprises. */
function pickFont(rng: Rng, pool: readonly FontFamily[], avoid?: string): FontFamily {
  const candidates = avoid ? pool.filter((f) => f.family !== avoid) : pool
  if (candidates.length === 0) throw new Error('No fonts in pool')
  const wildcard = rng.chance(WILDCARD_CHANCE)
  const drawn = wildcard
    ? rng.pick(candidates)
    : rng.weighted(candidates, candidates.map((f) => 1 / (f.rank + 20) ** 0.9))
  return drawn
}

/** Weights to request: always 400 for body-like use, plus 700 when it exists. */
function bodyWeights(font: FontFamily): number[] {
  const wanted = [snapWeight(font.weights, 400)]
  if (font.weights.includes(700)) wanted.push(700)
  return [...new Set(wanted)]
}

export function genType(rng: Rng, fonts: readonly FontFamily[], overrides: ResolvedOverrides): TypeChoice {
  // Draw everything in a fixed order, even if a twist overrides something.
  const drawnStrategy = rng.weighted(STRATEGIES, STRATEGY_WEIGHTS)
  const flip = rng.chance(0.5)
  const bodyIsSans = rng.chance(0.7)
  const scaleRatio = rng.weighted(SCALE_RATIOS, RATIO_WEIGHTS)
  const wantedWeight = rng.pick(HEADING_WEIGHTS)
  const drawnCase = rng.weighted(CASES, CASE_WEIGHTS)
  const tracking = rng.pick(TRACKINGS)

  const strategy = overrides['type.strategy'] ?? drawnStrategy
  const headingCase = overrides['type.headingCase'] ?? drawnCase

  const inCategory = (...cats: FontCategory[]) => fonts.filter((f) => cats.includes(f.category))
  const sans = inCategory('sans-serif')
  const serif = inCategory('serif')

  let heading: FontFamily
  let body: FontFamily
  switch (strategy) {
    case 'single': {
      // Mostly serif or sans; monospace only now and then.
      const pool = rng.chance(0.08) ? inCategory('monospace') : flip ? serif : sans
      heading = pickFont(rng, pool)
      body = heading
      break
    }
    case 'classification-contrast': {
      heading = pickFont(rng, flip ? serif : sans)
      body = pickFont(rng, flip ? sans : serif, heading.family)
      break
    }
    case 'display-neutral': {
      heading = pickFont(rng, rng.chance(0.85) ? inCategory('display') : inCategory('handwriting'))
      body = pickFont(rng, bodyIsSans ? sans : serif)
      break
    }
    case 'mono-accent': {
      heading = pickFont(rng, inCategory('monospace'))
      body = pickFont(rng, bodyIsSans ? sans : serif, heading.family)
      break
    }
  }

  const headingWeight = snapWeight(heading.weights, wantedWeight)
  const load =
    heading.family === body.family
      ? [{ family: heading.family, weights: [...new Set([...bodyWeights(body), headingWeight])].sort((a, b) => a - b) }]
      : [
          { family: heading.family, weights: [headingWeight] },
          { family: body.family, weights: bodyWeights(body) },
        ]

  return {
    strategy,
    headingFamily: heading.family,
    headingCategory: heading.category,
    bodyFamily: body.family,
    bodyCategory: body.category,
    scaleRatio,
    headingWeight,
    headingCase,
    tracking,
    load,
  }
}

/** Google Fonts CSS URL for the chosen families, asking only for weights that exist. */
export function googleFontsUrl(type: TypeChoice): string {
  const families = type.load
    .map((l) => `family=${encodeURIComponent(l.family).replace(/%20/g, '+')}:wght@${l.weights.join(';')}`)
    .join('&')
  return `https://fonts.googleapis.com/css2?${families}&display=swap`
}

/** Generic fallback so text stays readable while the font loads. */
export function genericFamily(category: FontCategory): string {
  switch (category) {
    case 'serif':
      return 'serif'
    case 'monospace':
      return 'monospace'
    case 'handwriting':
      return 'cursive'
    case 'display':
    case 'sans-serif':
      return 'sans-serif'
  }
}
