import { describe, expect, it } from 'vitest'
import { data } from '../data'
import { dimensionRng } from '../lib/prng'
import { generate } from './generate'
import { BODY_CATEGORIES, genType, googleFontsUrl, snapWeight } from './type'
import type { FontFamily } from './types'

const seeds = Array.from({ length: 1000 }, (_, i) => `type-${i}`)
const types = seeds.map((s) => generate(s, data).type)
const byName = new Map(data.fonts.map((f) => [f.family, f]))
const font = (name: string): FontFamily => byName.get(name)!

describe('type: valid picks', () => {
  it('only uses families from the snapshot, with weights they really have', () => {
    for (const t of types) {
      const h = font(t.headingFamily)
      const b = font(t.bodyFamily)
      expect(h, t.headingFamily).toBeDefined()
      expect(b, t.bodyFamily).toBeDefined()
      expect(h.weights).toContain(t.headingWeight)
      expect(h.category).toBe(t.headingCategory)
      expect(b.category).toBe(t.bodyCategory)
      for (const l of t.load) {
        for (const w of l.weights) expect(font(l.family).weights).toContain(w)
      }
    }
  })

  it('body fonts are only serif, sans-serif or monospace', () => {
    for (const t of types) expect(BODY_CATEGORIES).toContain(t.bodyCategory)
  })

  it('loads exactly the families used, once each', () => {
    for (const t of types) {
      const names = t.load.map((l) => l.family).sort()
      expect(names).toEqual([...new Set([t.headingFamily, t.bodyFamily])].sort())
    }
  })
})

describe('type: strategies', () => {
  it('each strategy follows its rule', () => {
    const seen = new Set<string>()
    for (const t of types) {
      seen.add(t.strategy)
      if (t.strategy === 'single') expect(t.headingFamily).toBe(t.bodyFamily)
      else expect(t.headingFamily).not.toBe(t.bodyFamily)
      if (t.strategy === 'classification-contrast') {
        expect(new Set([t.headingCategory, t.bodyCategory])).toEqual(new Set(['serif', 'sans-serif']))
      }
      if (t.strategy === 'display-neutral') {
        expect(['display', 'handwriting']).toContain(t.headingCategory)
      }
      if (t.strategy === 'mono-accent') expect(t.headingCategory).toBe('monospace')
    }
    expect(seen.size).toBe(4)
  })
})

describe('type: popularity weighting', () => {
  it('favors popular families but still reaches the long tail', () => {
    const ranks = types.map((t) => font(t.bodyFamily).rank)
    const sorted = [...ranks].sort((a, b) => a - b)
    const median = sorted[Math.floor(sorted.length / 2)]
    expect(median).toBeLessThan(data.fonts.length / 4)
    expect(ranks.filter((r) => r > data.fonts.length / 2).length).toBeGreaterThan(10)
    expect(new Set(types.map((t) => t.bodyFamily)).size).toBeGreaterThan(100)
  })
})

describe('type: parameters and overrides', () => {
  it('varies scale ratio, weight, case and tracking', () => {
    const count = (f: (t: (typeof types)[number]) => string | number) => new Set(types.map(f)).size
    expect(count((t) => t.scaleRatio)).toBe(8)
    expect(count((t) => t.headingCase)).toBe(3)
    expect(count((t) => t.tracking)).toBe(3)
    expect(count((t) => t.headingWeight)).toBeGreaterThanOrEqual(3)
  })

  it('twists force one font and caps without shifting other choices', () => {
    for (let i = 0; i < 200; i++) {
      const free = genType(dimensionRng(`ov-${i}`, 'type'), data.fonts, {})
      const single = genType(dimensionRng(`ov-${i}`, 'type'), data.fonts, { 'type.strategy': 'single' })
      const caps = genType(dimensionRng(`ov-${i}`, 'type'), data.fonts, { 'type.headingCase': 'upper' })
      expect(single.strategy).toBe('single')
      expect(single.headingFamily).toBe(single.bodyFamily)
      expect(caps.headingCase).toBe('upper')
      expect(caps.scaleRatio).toBe(free.scaleRatio)
      expect(caps.tracking).toBe(free.tracking)
      expect(single.scaleRatio).toBe(free.scaleRatio)
    }
  })

  it('briefs apply their twist', () => {
    let one = 0
    let caps = 0
    for (const s of seeds) {
      const b = generate(s, data)
      if (b.twist.id === 'one-font') {
        one++
        expect(b.type.headingFamily).toBe(b.type.bodyFamily)
      }
      if (b.twist.id === 'all-caps') {
        caps++
        expect(b.type.headingCase).toBe('upper')
      }
    }
    expect(one).toBeGreaterThan(0)
    expect(caps).toBeGreaterThan(0)
  })
})

describe('type: helpers, locks, determinism', () => {
  it('snapWeight picks the closest, heavier on ties', () => {
    expect(snapWeight([400, 700], 900)).toBe(700)
    expect(snapWeight([400], 300)).toBe(400)
    expect(snapWeight([300, 500], 400)).toBe(500)
  })

  it('builds a Google Fonts URL with encoded names and only real weights', () => {
    const url = googleFontsUrl({
      ...types[0],
      load: [
        { family: 'Playfair Display', weights: [400, 700] },
        { family: 'IBM Plex Mono', weights: [400] },
      ],
    })
    expect(url).toBe(
      'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=IBM+Plex+Mono:wght@400&display=swap',
    )
  })

  it('is deterministic and lockable', () => {
    const a = generate('x', data)
    expect(generate('x', data).type).toEqual(a.type)
    const b = generate('y', data, { type: a.type })
    expect(b.type).toEqual(a.type)
    expect(b.locked).toEqual(['type'])
  })

  it('golden type (changes only when the algorithm or snapshot changes on purpose)', () => {
    const t = generate('2026-11-28', data).type
    expect({ s: t.strategy, h: t.headingFamily, b: t.bodyFamily, r: t.scaleRatio, w: t.headingWeight }).toMatchInlineSnapshot(`
      {
        "b": "Source Sans 3",
        "h": "Cousine",
        "r": 1.125,
        "s": "mono-accent",
        "w": 700,
      }
    `)
  })
})
