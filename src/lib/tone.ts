import type { Tone, ToneDimension, ToneValue } from '../generator/types'

/** Spectrum labels, in -1 / 0 / 1 order. */
export const TONE_SPECTRUMS: Record<ToneDimension, readonly [string, string, string]> = {
  funnySerious: ['Funny', 'Balanced', 'Serious'],
  formalCasual: ['Formal', 'Balanced', 'Casual'],
  respectfulIrreverent: ['Respectful', 'Balanced', 'Irreverent'],
  enthusiasticMatterOfFact: ['Enthusiastic', 'Balanced', 'Matter-of-fact'],
}

export const TONE_ORDER = Object.keys(TONE_SPECTRUMS) as ToneDimension[]

/** The poles of a spectrum as "Funny ↔ Serious". */
export function spectrumName(dim: ToneDimension): string {
  const [a, , b] = TONE_SPECTRUMS[dim]
  return `${a} ↔ ${b}`
}

export function poleLabel(dim: ToneDimension, value: ToneValue): string {
  return TONE_SPECTRUMS[dim][value + 1]
}

/** "serious, formal" for the non-neutral positions of a tone; "balanced" if all are neutral. */
export function describeTone(tone: Tone): string {
  const parts = TONE_ORDER.filter((d) => tone[d] !== 0).map((d) => poleLabel(d, tone[d]).toLowerCase())
  return parts.length > 0 ? parts.join(', ') : 'balanced'
}
