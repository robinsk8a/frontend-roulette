import { describe, expect, it } from 'vitest'
import { createRng, dimensionRng, hashSeed } from './prng'

describe('golden values (change these only on purpose: they break every old seed)', () => {
  it('hashSeed', () => {
    expect(hashSeed('2026-11-28')).toBe(2020192330)
    expect(hashSeed('')).toBe(167010153)
  })

  it('createRng stream', () => {
    const r = createRng('2026-11-28')
    expect([r.next(), r.next(), r.next()]).toEqual([
      0.49067570152692497, 0.3969241543672979, 0.32432090234942734,
    ])
  })

  it('dimensionRng stream', () => {
    const d = dimensionRng('hello', 'palette')
    expect([d.int(1000), d.int(1000), d.int(1000)]).toEqual([454, 496, 27])
  })
})

describe('determinism and independence', () => {
  it('same seed gives the same stream', () => {
    const a = createRng('abc')
    const b = createRng('abc')
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next())
  })

  it('different seeds give different streams', () => {
    expect(createRng('abc').next()).not.toBe(createRng('abd').next())
  })

  it('dimensions are independent of each other', () => {
    const palette = dimensionRng('s', 'palette')
    const first = palette.next()
    // Burning numbers in another dimension must not move the palette stream.
    const type = dimensionRng('s', 'type')
    for (let i = 0; i < 50; i++) type.next()
    expect(dimensionRng('s', 'palette').next()).toBe(first)
    expect(dimensionRng('s', 'type').next()).not.toBe(first)
  })

  it('next stays in [0, 1)', () => {
    const r = createRng('range')
    for (let i = 0; i < 10_000; i++) {
      const v = r.next()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
})

describe('helpers', () => {
  it('int stays in range and covers it', () => {
    const r = createRng('int')
    const seen = new Set<number>()
    for (let i = 0; i < 1000; i++) seen.add(r.int(5))
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4])
  })

  it('pick returns members and rejects empty lists', () => {
    const r = createRng('pick')
    const items = ['a', 'b', 'c']
    for (let i = 0; i < 100; i++) expect(items).toContain(r.pick(items))
    expect(() => r.pick([])).toThrow()
  })

  it('weighted respects weights, including zero', () => {
    const r = createRng('weighted')
    const counts = { a: 0, b: 0, c: 0 }
    for (let i = 0; i < 10_000; i++) counts[r.weighted(['a', 'b', 'c'] as const, [1, 3, 0])]++
    expect(counts.c).toBe(0)
    expect(counts.b / counts.a).toBeGreaterThan(2.5)
    expect(counts.b / counts.a).toBeLessThan(3.5)
  })

  it('weighted rejects bad input', () => {
    const r = createRng('bad')
    expect(() => r.weighted([], [])).toThrow()
    expect(() => r.weighted(['a'], [1, 2])).toThrow()
    expect(() => r.weighted(['a', 'b'], [0, 0])).toThrow()
  })

  it('chance(0) never and chance(1) always', () => {
    const r = createRng('chance')
    for (let i = 0; i < 100; i++) {
      expect(r.chance(0)).toBe(false)
      expect(r.chance(1)).toBe(true)
    }
  })
})
