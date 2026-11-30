import type { ContrastPair } from '../generator/types'

/** Plain-words verdict for a contrast pair. */
export function contrastVerdict(pair: ContrastPair): string {
  if (pair.aa) return 'passes AA'
  if (pair.large) return 'large text and UI only'
  return 'fails AA'
}
