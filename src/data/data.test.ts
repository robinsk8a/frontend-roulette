import { describe, expect, it } from 'vitest'
import { generate, TONE_DIMENSIONS } from '../generator/generate'
import { data } from './index'

const unique = (xs: string[]) => new Set(xs).size === xs.length
const TONE_VALUES = [-1, 0, 1]

describe('starter data: shape and counts', () => {
  it('matches the research doc counts', () => {
    expect(data.goals).toHaveLength(7)
    expect(data.archetypes).toHaveLength(12)
    expect(data.toneWords).toHaveLength(37)
    expect(data.sectors).toHaveLength(20)
    expect(data.timeBoxes.map((t) => t.id)).toEqual(['45m', '90m', '3h'])
  })

  it('has unique ids and no duplicate list entries', () => {
    for (const list of [data.goals, data.archetypes, data.sectors, data.timeBoxes, data.twists, data.namedStyles]) {
      expect(unique(list.map((x) => x.id))).toBe(true)
    }
    expect(unique(data.toneWords.map((w) => w.word))).toBe(true)
    expect(unique(data.sectors.flatMap((s) => s.niches))).toBe(true)
    for (const [key, parts] of Object.entries(data.names.parts)) {
      expect(unique(parts), `names.parts.${key}`).toBe(true)
    }
  })

  it('has at least 2 niches per sector and valid usual tones', () => {
    for (const s of data.sectors) {
      expect(s.niches.length).toBeGreaterThanOrEqual(2)
      for (const d of TONE_DIMENSIONS) expect(TONE_VALUES).toContain(s.usualTone[d])
    }
  })
})

describe('starter data: tone', () => {
  it('tone word fits use known dimensions and positions', () => {
    for (const w of data.toneWords) {
      const entries = Object.entries(w.fits)
      expect(entries.length, w.word).toBeGreaterThan(0)
      for (const [dim, value] of entries) {
        expect(TONE_DIMENSIONS as readonly string[]).toContain(dim)
        expect([-1, 1]).toContain(value)
      }
    }
  })

  it('every non-neutral tone position has at least one fitting word', () => {
    for (const dim of TONE_DIMENSIONS) {
      for (const v of [-1, 1]) {
        expect(data.toneWords.some((w) => w.fits[dim] === v), `${dim}=${v}`).toBe(true)
      }
    }
  })

  it('every non-neutral position has at least 3 sample lines, with known placeholders', () => {
    const all: string[] = [...data.sampleLines.neutral]
    expect(data.sampleLines.neutral.length).toBeGreaterThanOrEqual(3)
    for (const dim of TONE_DIMENSIONS) {
      for (const v of ['-1', '1'] as const) {
        expect(data.sampleLines[dim][v].length, `${dim}[${v}]`).toBeGreaterThanOrEqual(3)
        all.push(...data.sampleLines[dim][v])
      }
    }
    for (const line of all) {
      for (const [, token] of line.matchAll(/\{(\w+)\}/g)) {
        expect(['name', 'niche', 'goal']).toContain(token)
      }
    }
  })
})

describe('starter data: names', () => {
  const { patterns, parts, blocklist } = data.names

  it('every template token has parts, and archetype weights point at real patterns', () => {
    for (const p of patterns) {
      for (const [, token] of p.template.matchAll(/\{(\w+)\}/g)) {
        expect(parts[token]?.length, `${p.id} {${token}}`).toBeGreaterThan(0)
      }
    }
    const ids = patterns.map((p) => p.id)
    for (const a of data.archetypes) {
      for (const id of Object.keys(a.namePatternWeights ?? {})) expect(ids).toContain(id)
    }
  })

  it('blocklist is lowercase and no possible name hits it', () => {
    for (const b of blocklist) expect(b).toBe(b.toLowerCase())
    const blocked = new Set(blocklist)
    const names: string[] = []
    for (const p of patterns) {
      // Expand every combination of tokens for this pattern.
      let combos = [p.template]
      for (const token of new Set([...p.template.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))) {
        combos = combos.flatMap((c) => parts[token].map((v) => c.replaceAll(`{${token}}`, v)))
      }
      names.push(...combos)
    }
    expect(names.length).toBeGreaterThan(1000)
    expect(names.filter((n) => blocked.has(n.toLowerCase()))).toEqual([])
  })
})

describe('starter data: generation over many seeds', () => {
  const briefs = Array.from({ length: 2000 }, (_, i) => generate(`real-${i}`, data))

  it('produces complete briefs', () => {
    for (const b of briefs) {
      expect(b.voice.sampleLine).not.toMatch(/[{}]/)
      expect(b.client.name.length).toBeGreaterThan(2)
      expect(b.personality.toneWords.length).toBeGreaterThanOrEqual(1)
    }
  })

  it('uses all of the variety in the data', () => {
    const seen = (f: (b: (typeof briefs)[number]) => string) => new Set(briefs.map(f)).size
    expect(seen((b) => b.twist.id)).toBe(data.twists.length)
    expect(seen((b) => b.goal.id)).toBe(7)
    expect(seen((b) => b.personality.archetype.id)).toBe(12)
    expect(seen((b) => b.client.sector.id)).toBe(20)
    expect(seen((b) => b.client.niche)).toBe(40)
    expect(seen((b) => b.timeBox.id)).toBe(3)
  })

  it('flags a believable share of tone clashes', () => {
    const share = briefs.filter((b) => b.voice.toneClash).length / briefs.length
    // Expected around 25%: a clash should be notable, not the norm.
    expect(share).toBeGreaterThan(0.15)
    expect(share).toBeLessThan(0.5)
  })
})
