import { describe, expect, it } from 'vitest'
import { data } from '../data'
import { generate } from '../generator/generate'
import { briefToMarkdown } from './markdown'
import { withSeed } from './seed'

const link = 'http://localhost:5175/?seed=abc'

describe('briefToMarkdown', () => {
  it('includes the key facts and the raw seed for many seeds', () => {
    for (let i = 0; i < 300; i++) {
      const b = generate(`md-${i}`, data)
      const md = briefToMarkdown(b, link)
      expect(md).toContain(b.client.name)
      expect(md).toContain(`\`${b.seed}\``)
      expect(md).toContain(link)
      expect(md).toContain(b.twist.label)
      expect(md).toContain(b.voice.sampleLine)
      expect(md).toContain('Fictional client')
      expect(md).not.toMatch(/undefined|\[object|NaN/)
    }
  })

  it('mentions the clash only when there is one', () => {
    let clash = 0
    let calm = 0
    for (let i = 0; i < 300; i++) {
      const b = generate(`md-${i}`, data)
      const has = briefToMarkdown(b, link).includes('Deliberate twist')
      expect(has).toBe(b.voice.toneClash)
      if (has) clash++
      else calm++
    }
    expect(clash).toBeGreaterThan(0)
    expect(calm).toBeGreaterThan(0)
  })
})

describe('withSeed', () => {
  it('replaces the seed and keeps other params', () => {
    expect(withSeed('?seed=a&lock=xyz', 'b')).toBe('?seed=b&lock=xyz')
    expect(withSeed('', 'b')).toBe('?seed=b')
  })
})
