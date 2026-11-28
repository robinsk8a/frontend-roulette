/**
 * Seeded randomness. The only source of random choices in the app.
 * (Math.random is never used; see CLAUDE.md.)
 *
 * Changing anything here changes every seed's output. The golden-value tests
 * in prng.test.ts exist to catch that.
 */

/** xmur3 string hash: turns any seed string into a 32-bit unsigned integer. */
export function hashSeed(seed: string): number {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return (h ^ (h >>> 16)) >>> 0
}

export interface Rng {
  /** Float in [0, 1). */
  next(): number
  /** Integer in [0, max). */
  int(max: number): number
  /** One item, uniformly. */
  pick<T>(items: readonly T[]): T
  /** One item, by relative weights (same length as items, all >= 0, sum > 0). */
  weighted<T>(items: readonly T[], weights: readonly number[]): T
  /** True with probability p. */
  chance(p: number): boolean
}

/** mulberry32 generator over a string seed. */
export function createRng(seed: string): Rng {
  let a = hashSeed(seed)
  const next = (): number => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (max: number): number => Math.floor(next() * max)
  return {
    next,
    int,
    pick: (items) => {
      if (items.length === 0) throw new Error('pick: empty list')
      return items[int(items.length)]
    },
    weighted: (items, weights) => {
      if (items.length === 0 || items.length !== weights.length) {
        throw new Error('weighted: items and weights must match and be non-empty')
      }
      const total = weights.reduce((sum, w) => sum + w, 0)
      if (!(total > 0)) throw new Error('weighted: weights must sum to more than 0')
      let r = next() * total
      for (let i = 0; i < items.length; i++) {
        r -= weights[i]
        if (r < 0) return items[i]
      }
      return items[items.length - 1]
    },
    chance: (p) => next() < p,
  }
}

/**
 * Each dimension draws from its own stream, so one dimension's results never
 * depend on how many random numbers another one consumed.
 */
export function dimensionRng(seed: string, dimension: string): Rng {
  return createRng(`${seed}::${dimension}`)
}
