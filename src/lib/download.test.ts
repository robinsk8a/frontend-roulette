import { describe, expect, it } from 'vitest'
import { exportFileName, slug } from './download'

describe('export file names', () => {
  it('make seeds filesystem-safe', () => {
    expect(slug('2026-11-28')).toBe('2026-11-28')
    expect(slug('Hello World!')).toBe('hello-world')
    expect(slug('ñandú ✨ a/b\\c')).toBe('and-a-b-c')
    expect(slug('///')).toBe('brief')
    expect(slug('x'.repeat(100))).toHaveLength(40)
  })

  it('builds names with the right extension', () => {
    expect(exportFileName('abc 1', 'json')).toBe('frontend-roulette-abc-1.json')
    expect(exportFileName('abc', 'svg')).toBe('frontend-roulette-abc.svg')
  })
})
