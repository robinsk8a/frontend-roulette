import { describe, expect, it } from 'vitest'
import twistsFile from '../data/twists.json'
import { decodeLocks, encodeLocks, locksFromSearch, setLocksParam } from '../lib/locks'
import { fixtureData as data } from './fixture'
import { generate, isToneClash, OVERRIDE_KEYS, TONE_DIMENSIONS } from './generate'
import { DIMENSIONS, type Tone } from './types'

const seeds = Array.from({ length: 300 }, (_, i) => `seed-${i}`)

describe('generate: determinism', () => {
  it('same seed, data and locks give an identical brief', () => {
    for (const s of seeds.slice(0, 50)) {
      expect(generate(s, data)).toEqual(generate(s, data))
    }
  })

  it('different seeds give different briefs', () => {
    const names = new Set(seeds.map((s) => JSON.stringify(generate(s, data))))
    expect(names.size).toBe(seeds.length)
  })

  it('golden brief (changes only when the generator or data changes on purpose)', () => {
    const b = generate('2026-11-28', data)
    expect({
      twist: b.twist.id,
      timeBox: b.timeBox.id,
      goal: b.goal.id,
      archetype: b.personality.archetype.id,
      name: b.client.name,
      niche: b.client.niche,
    }).toMatchInlineSnapshot(`
      {
        "archetype": "ruler",
        "goal": "sell",
        "name": "The Restless Lantern",
        "niche": "indie cinema",
        "timeBox": "3h",
        "twist": "one-micro-interaction",
      }
    `)
  })
})

describe('generate: brief is complete and valid', () => {
  it('fills every dimension from the data', () => {
    for (const s of seeds) {
      const b = generate(s, data)
      expect(b.seed).toBe(s)
      expect(b.dataVersion).toBe('test-1')
      expect(b.locked).toEqual([])
      expect(data.timeBoxes.map((t) => t.id)).toContain(b.timeBox.id)
      expect(data.goals.map((g) => g.id)).toContain(b.goal.id)
      expect(data.sectors.find((x) => x.id === b.client.sector.id)?.niches).toContain(b.client.niche)
      expect(b.personality.toneWords.length).toBeGreaterThanOrEqual(1)
      expect(b.personality.toneWords.length).toBeLessThanOrEqual(2)
      expect(b.voice.sampleLine).not.toMatch(/[{}]/)
      expect(data.names.blocklist).not.toContain(b.client.name.toLowerCase())
    }
  })

  it('never leaves a "roll" in twist overrides and resolves named styles', () => {
    const styleIds = data.namedStyles.map((n) => n.id)
    let sawNamedStyle = false
    for (const s of seeds) {
      const t = generate(s, data).twist
      expect(Object.values(t.overrides)).not.toContain('roll')
      if (t.id === 'named-style') {
        sawNamedStyle = true
        expect(styleIds).toContain(t.overrides['shape.namedStyle'])
      }
    }
    expect(sawNamedStyle).toBe(true)
  })
})

describe('generate: locks', () => {
  it('a locked dimension keeps its value whatever the seed', () => {
    const base = generate('lock-base', data)
    for (const s of seeds.slice(0, 100)) {
      const b = generate(s, data, { goal: base.goal, personality: base.personality, twist: base.twist })
      expect(b.goal).toEqual(base.goal)
      expect(b.personality).toEqual(base.personality)
      expect(b.twist).toEqual(base.twist)
      expect(b.locked).toEqual(['twist', 'goal', 'personality'])
    }
  })

  it('locking one dimension does not change the others', () => {
    for (const s of seeds.slice(0, 50)) {
      const free = generate(s, data)
      const locked = generate(s, data, { goal: { id: 'x', label: 'Other' } })
      expect(locked.goal.id).toBe('x')
      expect(locked.twist).toEqual(free.twist)
      expect(locked.timeBox).toEqual(free.timeBox)
      expect(locked.personality).toEqual(free.personality)
      expect(locked.client).toEqual(free.client)
    }
  })

  it('locked personality and client survive a re-seed, with voice rederived', () => {
    const base = generate('a', data)
    const b = generate('b', data, { personality: base.personality, client: base.client })
    expect(b.personality).toEqual(base.personality)
    expect(b.client).toEqual(base.client)
    expect(b.voice.usualTone).toEqual(base.voice.usualTone)
  })
})

describe('tone clash', () => {
  const t = (a: -1 | 0 | 1, b: -1 | 0 | 1, c: -1 | 0 | 1, d: -1 | 0 | 1): Tone => ({
    funnySerious: a,
    formalCasual: b,
    respectfulIrreverent: c,
    enthusiasticMatterOfFact: d,
  })

  it('flags two or more opposite positions, not neutral ones or a single mismatch', () => {
    expect(isToneClash(t(-1, 0, 0, 0), t(1, 0, 0, 0))).toBe(false)
    expect(isToneClash(t(-1, 1, 0, 0), t(1, -1, 0, 0))).toBe(true)
    expect(isToneClash(t(-1, 1, 1, 1), t(1, -1, -1, -1))).toBe(true)
    expect(isToneClash(t(0, 0, 0, 0), t(1, 1, 1, 1))).toBe(false)
    expect(isToneClash(t(1, 1, 1, 1), t(1, 1, 1, 1))).toBe(false)
    expect(isToneClash(t(1, 1, 1, 1), t(0, 0, 0, 0))).toBe(false)
  })

  it('brief matches the rule', () => {
    for (const s of seeds) {
      const b = generate(s, data)
      expect(b.voice.toneClash).toBe(isToneClash(b.personality.tone, b.voice.usualTone))
    }
    expect(TONE_DIMENSIONS).toHaveLength(4)
  })
})

describe('data files', () => {
  it('twists use only known override keys and unique ids', () => {
    const ids = new Set<string>()
    for (const tw of twistsFile.twists) {
      expect(ids.has(tw.id)).toBe(false)
      ids.add(tw.id)
      for (const key of Object.keys(tw.overrides)) {
        expect(OVERRIDE_KEYS as readonly string[]).toContain(key)
      }
    }
  })
})

describe('locks in the URL', () => {
  it('round-trips through base64url, including non-ASCII text', () => {
    const b = generate('url', data)
    const locks = { goal: b.goal, client: { ...b.client, name: 'Ñandú & Hijos ✨' } }
    const encoded = encodeLocks(locks)
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(decodeLocks(encoded)).toEqual(locks)
  })

  it('drops malformed input instead of throwing', () => {
    expect(decodeLocks('not-base64!!')).toEqual({})
    expect(decodeLocks(encodeLocks({}))).toEqual({})
    expect(decodeLocks(btoa('[1,2]'))).toEqual({})
    expect(decodeLocks(btoa(JSON.stringify({ goal: 'nope', bogus: 1 })))).toEqual({})
  })

  it('reads and writes the lock param', () => {
    const b = generate('param', data)
    const params = new URLSearchParams('?seed=abc')
    setLocksParam(params, { goal: b.goal })
    expect(locksFromSearch(`?${params}`)).toEqual({ goal: b.goal })
    setLocksParam(params, {})
    expect(params.has('lock')).toBe(false)
  })

  it('knows every lockable dimension', () => {
    expect([...DIMENSIONS]).toEqual(['twist', 'timeBox', 'goal', 'personality', 'client', 'palette', 'type', 'shape', 'layout'])
  })
})
