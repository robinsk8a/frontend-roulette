import { describe, expect, it } from 'vitest'
import { randomSeed, searchForSeed, seedFromSearch, todaySeed } from './seed'

describe('todaySeed', () => {
  it('formats local date as YYYY-MM-DD with zero padding', () => {
    expect(todaySeed(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(todaySeed(new Date(2026, 10, 28, 23, 59))).toBe('2026-11-28')
  })
})

describe('randomSeed', () => {
  it('is 8 url-safe characters and varies', () => {
    const seeds = new Set(Array.from({ length: 50 }, randomSeed))
    for (const s of seeds) expect(s).toMatch(/^[0-9a-z]{8}$/)
    expect(seeds.size).toBeGreaterThan(45)
  })
})

describe('URL round trip', () => {
  const now = new Date(2026, 10, 28)

  it('reads the seed param', () => {
    expect(seedFromSearch('?seed=abc123', now)).toBe('abc123')
  })

  it('falls back to today when missing or blank', () => {
    expect(seedFromSearch('', now)).toBe('2026-11-28')
    expect(seedFromSearch('?seed=', now)).toBe('2026-11-28')
    expect(seedFromSearch('?seed=%20%20', now)).toBe('2026-11-28')
    expect(seedFromSearch('?other=1', now)).toBe('2026-11-28')
  })

  it('round-trips awkward typed seeds', () => {
    for (const seed of ['hello world', 'a&b=c', 'ñandú ✨', '2026-11-28']) {
      expect(seedFromSearch(searchForSeed(seed), now)).toBe(seed)
    }
  })
})
