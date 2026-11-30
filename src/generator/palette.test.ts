import { oklch as toOklch, parse } from 'culori'
import { describe, expect, it } from 'vitest'
import { data } from '../data'
import { dimensionRng } from '../lib/prng'
import { generate } from './generate'
import { contrastRatio, genPalette } from './palette'
import type { Palette, PaletteRole } from './types'

const seeds = Array.from({ length: 1000 }, (_, i) => `pal-${i}`)
const palettes = seeds.map((s) => generate(s, data).palette)
const color = (p: Palette, role: PaletteRole) => p.roles.find((r) => r.role === role)!

describe('palette: the AA guarantee', () => {
  it('text on background passes 4.5:1 on the final sRGB values, for 1,000 seeds', () => {
    for (const p of palettes) {
      const ratio = contrastRatio(color(p, 'text').hex, color(p, 'background').hex)
      expect(ratio).toBeGreaterThanOrEqual(4.5)
      expect(p.contrast.find((c) => c.foreground === 'text' && c.background === 'background')?.aa).toBe(true)
    }
  })

  it('reports ratios that match the hex values', () => {
    for (const p of palettes.slice(0, 200)) {
      for (const c of p.contrast) {
        expect(c.ratio).toBe(contrastRatio(color(p, c.foreground).hex, color(p, c.background).hex))
        expect(c.aa).toBe(c.ratio >= 4.5)
        expect(c.large).toBe(c.ratio >= 3)
      }
    }
  })
})

describe('palette: structure', () => {
  it('always has the base roles, valid hex and consistent css, and one accent per accentCount', () => {
    for (const p of palettes) {
      const roles = p.roles.map((r) => r.role)
      for (const r of ['background', 'surface', 'text', 'mutedText', 'primary', 'border'] as const) {
        expect(roles).toContain(r)
      }
      expect(roles.filter((r) => r.startsWith('accent'))).toHaveLength(p.accentCount)
      expect(p.accentCount).toBeGreaterThanOrEqual(1)
      expect(p.accentCount).toBeLessThanOrEqual(3)
      for (const r of p.roles) {
        expect(r.hex).toMatch(/^#[0-9a-f]{6}$/)
        expect(r.css).toMatch(/^oklch\([\d.]+% [\d.]+ [\d.]+\)$/)
      }
    }
  })

  it('varies across seeds', () => {
    const count = (f: (p: Palette) => string | number) => new Set(palettes.map(f)).size
    expect(count((p) => p.harmony)).toBe(6)
    expect(count((p) => p.theme)).toBe(3)
    expect(count((p) => p.chroma)).toBe(3)
    expect(count((p) => p.neutral)).toBe(3)
    expect(count((p) => p.accentCount)).toBe(3)
    expect(count((p) => p.baseHue)).toBeGreaterThan(300)
  })

  it('themes set the background lightness', () => {
    for (const p of palettes) {
      const l = color(p, 'background').oklch.l
      if (p.theme === 'light') expect(l).toBeGreaterThan(0.9)
      if (p.theme === 'dark') expect(l).toBeLessThan(0.3)
      if (p.theme === 'mid') expect(l).toBeGreaterThan(0.5)
    }
  })
})

describe('palette: gamut mapping keeps hue', () => {
  it('colors with real chroma stay near their requested hue', () => {
    let checked = 0
    for (const p of palettes) {
      const primary = color(p, 'primary')
      if (primary.oklch.c < 0.04) continue
      const diff = Math.abs(((primary.oklch.h - p.baseHue + 540) % 360) - 180)
      expect(diff).toBeLessThan(12)
      checked++
    }
    expect(checked).toBeGreaterThan(900)
  })

  it('hex values are real sRGB colors that read back close to the stored oklch', () => {
    for (const p of palettes.slice(0, 100)) {
      for (const r of p.roles) {
        const back = toOklch(parse(r.hex))!
        expect(Math.abs((back.l ?? 0) - r.oklch.l)).toBeLessThan(0.001)
      }
    }
  })
})

describe('palette: harmony hues', () => {
  const hueDiff = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

  it('monochromatic accents stay on the base hue; complementary accents sit opposite', () => {
    for (const p of palettes) {
      const accent = color(p, 'accent')
      if (accent.oklch.c < 0.05) continue
      if (p.harmony === 'monochromatic') expect(hueDiff(accent.oklch.h, p.baseHue)).toBeLessThan(20)
      if (p.harmony === 'complementary') expect(hueDiff(accent.oklch.h, p.baseHue + 180)).toBeLessThan(15)
    }
  })
})

describe('palette: twist overrides', () => {
  const draw = (overrides: Parameters<typeof genPalette>[1], i: number) =>
    genPalette(dimensionRng(`ov-${i}`, 'palette'), overrides)

  it('respects theme, accentCount and harmony overrides and still passes AA', () => {
    for (let i = 0; i < 200; i++) {
      const dark = draw({ 'palette.theme': 'dark' }, i)
      expect(dark.theme).toBe('dark')
      expect(color(dark, 'background').oklch.l).toBeLessThan(0.3)

      const few = draw({ 'palette.accentCount': 1 }, i)
      expect(few.accentCount).toBe(1)

      const mono = draw({ 'palette.harmony': 'monochromatic' }, i)
      expect(mono.harmony).toBe('monochromatic')

      for (const p of [dark, few, mono]) {
        expect(contrastRatio(color(p, 'text').hex, color(p, 'background').hex)).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('an override never shifts the other choices', () => {
    for (let i = 0; i < 100; i++) {
      const free = draw({}, i)
      const forced = draw({ 'palette.theme': 'dark' }, i)
      expect(forced.baseHue).toBe(free.baseHue)
      expect(forced.chroma).toBe(free.chroma)
      expect(forced.neutral).toBe(free.neutral)
      expect(forced.harmony).toBe(free.harmony)
    }
  })

  it('briefs apply their twist to the palette', () => {
    let dark = 0
    for (const s of seeds) {
      const b = generate(s, data)
      if (b.twist.id === 'dark-only') {
        dark++
        expect(b.palette.theme).toBe('dark')
      }
      if (b.twist.id === 'max-3-colors') expect(b.palette.accentCount).toBe(1)
      if (b.twist.id === 'monochrome') expect(b.palette.harmony).toBe('monochromatic')
    }
    expect(dark).toBeGreaterThan(0)
  })
})

describe('palette: locks and determinism', () => {
  it('is deterministic and locking it keeps it across seeds', () => {
    const a = generate('x', data)
    expect(generate('x', data).palette).toEqual(a.palette)
    const b = generate('y', data, { palette: a.palette })
    expect(b.palette).toEqual(a.palette)
    expect(b.locked).toEqual(['palette'])
  })

  it('does not change other dimensions', () => {
    const base = generate('z', data)
    expect({ ...base, palette: undefined, locked: undefined }).toEqual({
      ...generate('z', data, { palette: generate('other', data).palette }),
      palette: undefined,
      locked: undefined,
    })
  })

  it('golden palette (changes only when the algorithm changes on purpose)', () => {
    const p = generate('2026-11-28', data).palette
    expect({
      harmony: p.harmony,
      baseHue: p.baseHue,
      theme: p.theme,
      hexes: p.roles.map((r) => `${r.role}:${r.hex}`),
    }).toMatchInlineSnapshot(`
      {
        "baseHue": 123,
        "harmony": "split-complementary",
        "hexes": [
          "background:#f1f7ff",
          "surface:#f7feff",
          "text:#1d2228",
          "mutedText:#50565d",
          "primary:#546f00",
          "accent:#5d6ff5",
          "border:#81878f",
        ],
        "theme": "light",
      }
    `)
  })
})
