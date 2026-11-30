import { describe, expect, it } from 'vitest'
import { data } from '../data'
import { generate } from '../generator/generate'
import { batchSeeds, varietyReport } from './variety'

const batches = Array.from({ length: 200 }, (_, i) => batchSeeds('tune', i + 1).map((s) => generate(s, data)))
const reports = batches.map(varietyReport)

describe('variety report', () => {
  it('counts what it says', () => {
    const [a] = batches
    const r = varietyReport(a)
    expect(r.count).toBe(12)
    expect(r.combos).toBeLessThanOrEqual(12)
    expect(r.archetypes).toBeLessThanOrEqual(8)
    expect(varietyReport([a[0], a[0]]).adjacentSameHero).toBe(1)
  })

  it('builds 12 distinct, stable seeds per batch', () => {
    expect(new Set(batchSeeds('x', 3)).size).toBe(12)
    expect(batchSeeds('x', 3)).toEqual(batchSeeds('x', 3))
  })

  // The tuning target: most random batches of 12 should pass the variety check.
  it('at least 85% of random batches of 12 pass the variety proxy', () => {
    const rate = reports.filter((r) => r.passes).length / reports.length
    const avg = (f: (r: (typeof reports)[number]) => number) => reports.reduce((s, r) => s + f(r), 0) / reports.length
    console.info(
      `variety: pass ${(rate * 100).toFixed(0)}%, combos ${avg((r) => r.combos).toFixed(1)}, archetypes ${avg((r) => r.archetypes).toFixed(1)}, adjacent-same ${avg((r) => r.adjacentSameHero).toFixed(2)}`,
    )
    expect(rate).toBeGreaterThan(0.85)
  })
})
