import { describe, expect, it } from 'vitest'
import { data } from '../../data'
import { generate } from '../generate'
import type { Layout, Rect, Region } from '../types'
import { CANVAS_WIDTH } from './grid'
import { BUILDERS, MIN_H, MIN_W } from './sections'

const seeds = Array.from({ length: 1000 }, (_, i) => `wf-${i}`)
const briefs = seeds.map((s) => generate(s, data))
const layouts: Layout[] = briefs.map((b) => b.layout)
const sectionDefs = new Map(data.layout.sections.map((s) => [s.id, s]))

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

describe('layout data and builders agree', () => {
  it('every catalog variant has a builder and every builder is in the catalog', () => {
    for (const def of data.layout.sections) {
      expect(Object.keys(BUILDERS[def.id] ?? {}).sort(), def.id).toEqual([...def.variants].sort())
    }
    expect(Object.keys(BUILDERS).sort()).toEqual(data.layout.sections.map((s) => s.id).sort())
  })

  it('page archetypes only reference real sections and variants', () => {
    for (const a of data.layout.pageArchetypes) {
      for (const [type, variant] of a.sections) {
        const def = sectionDefs.get(type)
        expect(def, `${a.id}: ${type}`).toBeDefined()
        for (const v of [variant ?? []].flat()) expect(def!.variants, `${a.id}: ${type}/${v}`).toContain(v)
      }
    }
    for (const list of Object.values(data.layout.goalExtras)) {
      for (const t of list) expect(sectionDefs.has(t)).toBe(true)
    }
  })
})

describe('F5: readability rules over 1,000 seeds', () => {
  it('exactly one h1 per page, and it is the first heading', () => {
    for (const l of layouts) {
      const headings = l.sections.flatMap((s) => s.regions.filter((r) => r.role === 'heading'))
      expect(headings.filter((h) => h.level === 1)).toHaveLength(1)
      expect(headings[0].level).toBe(1)
      for (const h of headings.slice(1)) expect(h.level).toBe(2)
    }
  })

  it('every content section has exactly one heading; nav and footer have none', () => {
    for (const l of layouts) {
      for (const s of l.sections) {
        const n = s.regions.filter((r) => r.role === 'heading').length
        expect(n, `${l.archetype.id}/${s.type}/${s.variant}`).toBe(sectionDefs.get(s.type)!.heading ? 1 : 0)
      }
    }
  })

  it('has a reachable CTA in the core page when the goal needs one', () => {
    let checked = 0
    for (const b of briefs) {
      if (!data.layout.ctaGoals.includes(b.goal.id)) continue
      checked++
      const core = b.layout.sections.filter((s) => !s.stretch)
      expect(core.some((s) => s.regions.some((r) => r.role === 'cta')), `${b.seed} ${b.layout.archetype.id}`).toBe(true)
    }
    expect(checked).toBeGreaterThan(300)
  })

  it('no region is smaller than the minimum size', () => {
    for (const l of layouts) {
      for (const s of l.sections) {
        for (const r of s.regions) {
          expect(r.rect.w, `${s.type}/${s.variant} ${r.role}`).toBeGreaterThanOrEqual(MIN_W)
          expect(r.rect.h, `${s.type}/${s.variant} ${r.role}`).toBeGreaterThanOrEqual(MIN_H)
        }
      }
    }
  })

  it('regions stay inside their section and the 1440 px canvas', () => {
    for (const l of layouts) {
      for (const s of l.sections) {
        for (const r of s.regions) {
          const { x, y, w, h } = r.rect
          expect(x, `${s.type}/${s.variant} ${r.role}`).toBeGreaterThanOrEqual(0)
          expect(x + w, `${s.type}/${s.variant} ${r.role}`).toBeLessThanOrEqual(CANVAS_WIDTH)
          expect(y).toBeGreaterThanOrEqual(s.rect.y)
          expect(y + h, `${s.type}/${s.variant} ${r.role}`).toBeLessThanOrEqual(s.rect.y + s.rect.h)
        }
      }
    }
  })

  it('nothing overlaps (the bleed-and-overlap operator is not in v1)', () => {
    for (const l of layouts) {
      for (const s of l.sections) {
        const rs: Region[] = s.regions
        for (let i = 0; i < rs.length; i++) {
          for (let j = i + 1; j < rs.length; j++) {
            expect(overlaps(rs[i].rect, rs[j].rect), `${l.archetype.id}/${s.type}/${s.variant}: ${rs[i].role} x ${rs[j].role}`).toBe(false)
          }
        }
      }
    }
  })

  it('sections stack without gaps and the page height is their sum', () => {
    for (const l of layouts) {
      let y = 0
      for (const s of l.sections) {
        expect(s.rect.y).toBe(y)
        expect(s.rect.x).toBe(0)
        expect(s.rect.w).toBe(CANVAS_WIDTH)
        y += s.rect.h
      }
      expect(l.height).toBe(y)
      expect(l.width).toBe(CANVAS_WIDTH)
    }
  })

  it('all numbers are whole pixels', () => {
    for (const l of layouts.slice(0, 200)) {
      for (const s of l.sections) {
        for (const r of s.regions) {
          for (const v of Object.values(r.rect)) expect(Number.isInteger(v)).toBe(true)
        }
      }
    }
  })
})

describe('F5: time box, twists and the grid label', () => {
  it('core content sections never exceed the time box; nav and footer are always core', () => {
    for (const b of briefs) {
      const content = b.layout.sections.filter((s) => s.type !== 'nav' && s.type !== 'footer')
      expect(content.filter((s) => !s.stretch).length).toBeLessThanOrEqual(b.timeBox.maxSections)
      for (const s of b.layout.sections) if (s.type === 'nav' || s.type === 'footer') expect(s.stretch).toBe(false)
      content.forEach((s, i) => expect(s.stretch).toBe(i >= b.timeBox.maxSections))
    }
  })

  it('twists apply: "404 as home" is one screen; "centered" centers the axis', () => {
    let seen404 = 0
    let seenCentered = 0
    for (const b of briefs) {
      if (b.twist.id === '404-home') {
        seen404++
        expect(b.layout.archetype.id).toBe('single-screen')
        expect(b.layout.sections).toHaveLength(1)
        expect(b.layout.height).toBe(900)
      }
      if (b.twist.id === 'centered') {
        seenCentered++
        expect(b.layout.grid.axis).toBe('center')
      }
    }
    expect(seen404).toBeGreaterThan(0)
    expect(seenCentered).toBeGreaterThan(0)
  })

  it('prints the grid as a short label', () => {
    for (const l of layouts) {
      expect(l.gridLabel).toContain(`${l.grid.margin} margins`)
      expect(l.gridLabel).toContain(`${l.grid.axis} axis`)
      if (l.grid.type !== 'manuscript') expect(l.gridLabel).toContain(`${l.grid.columns}-column`)
      if (l.grid.ratio) expect(l.gridLabel).toContain(`${l.grid.ratio[0]}:${l.grid.ratio[1]}`)
    }
  })

  it('goal shifts the odds of page archetypes without forcing them', () => {
    const share = (goal: string, arch: string) => {
      const group = briefs.filter((b) => b.goal.id === goal && b.twist.id !== '404-home')
      return group.filter((b) => b.layout.archetype.id === arch).length / group.length
    }
    expect(share('event', 'event')).toBeGreaterThan(share('sell', 'event'))
    expect(share('showcase', 'portfolio')).toBeGreaterThan(share('sell', 'portfolio'))
    expect(share('sell', 'ecommerce')).toBeGreaterThan(share('inform', 'ecommerce'))
    // ...but never exclusive
    expect(share('showcase', 'saas')).toBeGreaterThan(0)
  })
})

describe('F5: variety and determinism', () => {
  it('uses every page archetype, grid type, operator and axis', () => {
    const set = (f: (l: Layout) => string[]) => new Set(layouts.flatMap(f))
    expect(set((l) => [l.archetype.id]).size).toBe(data.layout.pageArchetypes.length)
    expect(set((l) => [l.grid.type]).size).toBe(5)
    expect(set((l) => l.breakOperators).size).toBe(4)
    expect(set((l) => [l.grid.axis]).size).toBe(3)
    expect(set((l) => [l.density]).size).toBe(3)
    expect(set((l) => [String(l.grid.columns)]).size).toBeGreaterThanOrEqual(6)
  })

  it('exercises every section type and variant', () => {
    const seen = new Set(layouts.flatMap((l) => l.sections.map((s) => `${s.type}/${s.variant}`)))
    const missing: string[] = []
    for (const def of data.layout.sections) {
      for (const v of def.variants) if (!seen.has(`${def.id}/${v}`)) missing.push(`${def.id}/${v}`)
    }
    expect(missing).toEqual([])
  })

  it('is deterministic', () => {
    for (const s of seeds.slice(0, 50)) expect(generate(s, data).layout).toEqual(generate(s, data).layout)
  })

  it('golden layout (changes only when the algorithm or data changes on purpose)', () => {
    const l = generate('2026-11-28', data).layout
    expect({
      a: l.archetype.id,
      g: l.gridLabel,
      ops: l.breakOperators,
      sections: l.sections.map((s) => `${s.type}/${s.variant}${s.stretch ? '*' : ''}`),
      h: l.height,
    }).toMatchInlineSnapshot(`
      {
        "a": "saas",
        "g": "9-column modular, 5 rows, regular margins, tight gutters, left axis",
        "h": 4556,
        "ops": [],
        "sections": [
          "nav/center",
          "hero/type-only",
          "logos/grid",
          "features/cols",
          "steps/vertical",
          "testimonials/single",
          "pricing/featured-middle",
          "faq/grouped",
          "cta/centered",
          "footer/fat",
        ],
      }
    `)
  })
})
