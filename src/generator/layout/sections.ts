import type { Rng } from '../../lib/prng'
import type { Axis, Density, Region, SlotRole } from '../types'
import { CANVAS_WIDTH, MIN_TRACK, type Geo } from './grid'

/**
 * Section builders: one function per section variant. Each returns regions with
 * y relative to the section top, plus the section height. Only a few primitives
 * are used (head, cells, stack), so variants stay short.
 */

export interface Ctx {
  g: Geo
  rng: Rng
  density: Density
  axis: Axis
  /** Storytelling pages use taller sections. */
  tall: boolean
  /** This section carries the page's h1, so its heading is drawn larger. */
  lead: boolean
}
export interface Built {
  regions: Region[]
  height: number
}
export type Builder = (c: Ctx) => Built

export const MIN_W = MIN_TRACK
export const MIN_H = 24

// ---------- primitives ----------

const reg = (role: SlotRole, x: number, y: number, w: number, h: number, extra: { level?: 1 | 2; note?: string } = {}): Region => ({
  role,
  rect: { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) },
  ...extra,
})

const pad = (c: Ctx) => ({ sparse: 120, normal: 80, dense: 48 })[c.density]
/** Media height scaled by density (and by storytelling's taller sections). */
const mh = (c: Ctx, base: number) =>
  Math.round(base * ({ sparse: 1.35, normal: 1, dense: 0.8 })[c.density] * (c.tall ? 1.4 : 1))
const count = (c: Ctx, min: number, max: number) =>
  c.density === 'sparse' ? min : c.density === 'dense' ? max : min + c.rng.int(max - min + 1)
const gapY = (c: Ctx) => Math.max(16, c.g.gutter)
const finish = (c: Ctx, regions: Region[], end: number): Built => ({ regions, height: Math.round(end + pad(c)) })

function alignX(c: Ctx, width: number, align: Axis = c.axis): number {
  const w = Math.min(width, c.g.w)
  return align === 'left' ? c.g.x0 : align === 'center' ? c.g.x0 + (c.g.w - w) / 2 : c.g.x0 + c.g.w - w
}

interface HeadOpts {
  align?: Axis
  eyebrow?: boolean
  body?: boolean
  ctas?: number
  /** Block width in px. */
  width?: number
  /** Draw the heading large (hero-style). Defaults to whether this is the lead section. */
  big?: boolean
  /** Place inside this column span instead of the full content area. */
  area?: { x: number; w: number }
}

/** Heading block: optional eyebrow, one heading, optional body and CTAs. Returns the bottom edge. */
function head(c: Ctx, y: number, o: HeadOpts = {}): { regions: Region[]; end: number } {
  const align = o.align ?? c.axis
  const big = o.big ?? c.lead
  const area = o.area ?? { x: c.g.x0, w: c.g.w }
  const bw = Math.min(area.w, o.width ?? (big ? 900 : 640))
  const bx = (w: number) =>
    align === 'left' ? area.x : align === 'center' ? area.x + (area.w - Math.min(w, area.w)) / 2 : area.x + area.w - Math.min(w, area.w)
  const regions: Region[] = []
  let cy = y
  if (o.eyebrow) {
    regions.push(reg('eyebrow', bx(160), cy, 160, 24))
    cy += 40
  }
  const hh = big ? 140 : 56
  regions.push(reg('heading', bx(bw), cy, bw, hh, { level: 2 }))
  cy += hh + 24
  if (o.body) {
    const w = Math.min(bw, 560)
    regions.push(reg('body', bx(w), cy, w, 88))
    cy += 88 + 24
  }
  if (o.ctas) {
    const bwCta = Math.min(160, Math.floor((area.w - 16 * (o.ctas - 1)) / o.ctas))
    const total = o.ctas * bwCta + (o.ctas - 1) * 16
    for (let i = 0; i < o.ctas; i++) regions.push(reg('cta', bx(total) + i * (bwCta + 16), cy, bwCta, 48, { note: i ? 'secondary' : 'primary' }))
    cy += 48 + 24
  }
  return { regions, end: cy - 24 }
}

/** n equal cells in rows of `perRow`, snapped to column groups. */
function cells(
  c: Ctx,
  y: number,
  n: number,
  h: number,
  perRow: number = n,
  role: SlotRole = 'card',
  note?: string,
  area?: { x: number; w: number },
): { regions: Region[]; end: number } {
  const inner = area ?? { x: c.g.x0, w: c.g.w }
  const maxFit = Math.max(1, Math.floor((inner.w + c.g.gutter) / (MIN_W + c.g.gutter)))
  const per = Math.max(1, Math.min(perRow, maxFit, n))
  const slots = area ? equalCells(inner, per, c.g.gutter) : c.g.groups(per)
  const rows = Math.ceil(n / per)
  const regions: Region[] = []
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / per)
    const s = slots[i % per]
    regions.push(reg(role, s.x, y + r * (h + gapY(c)), s.w, h, note ? { note } : {}))
  }
  return { regions, end: y + rows * h + (rows - 1) * gapY(c) }
}

function equalCells(area: { x: number; w: number }, n: number, gap: number) {
  const w = Math.floor((area.w - gap * (n - 1)) / n)
  return Array.from({ length: n }, (_, i) => ({ x: area.x + i * (w + gap), w }))
}

/** Rows stacked vertically inside an area. */
function stack(y: number, n: number, h: number, role: SlotRole, area: { x: number; w: number }, gap = 16, note?: string) {
  const regions: Region[] = []
  for (let i = 0; i < n; i++) regions.push(reg(role, area.x, y + i * (h + gap), area.w, h, note ? { note } : {}))
  return { regions, end: y + n * h + (n - 1) * gap }
}

/** A centered or axis-aligned area of the given width. */
const areaOf = (c: Ctx, width: number, align: Axis = c.axis) => {
  const w = Math.min(width, c.g.w)
  return { x: alignX(c, w, align), w }
}

// ---------- navigation ----------

const navBar = (variant: 'left' | 'center' | 'split' | 'hidden') => (c: Ctx): Built => {
  const h = 72
  const x0 = c.g.x0
  const right = c.g.x0 + c.g.w
  const y = 20
  const regions: Region[] = []
  const logo = (x: number) => reg('logo', x, y, 120, 32)
  const nav = (x: number, w: number) => reg('nav', x, y + 4, Math.min(w, c.g.w - 300), 24)
  const cta = () => reg('cta', right - 128, y - 4, 128, 40, { note: 'primary' })
  if (variant === 'left') regions.push(logo(x0), nav(right - 128 - 24 - 420, 420), cta())
  if (variant === 'center') regions.push(nav(x0, 300), logo(x0 + c.g.w / 2 - 60), cta())
  if (variant === 'split') regions.push(nav(x0 + 144, 360), logo(x0), cta())
  if (variant === 'hidden') regions.push(logo(x0), reg('nav', right - 128 - 24 - MIN_W, y - 4, MIN_W, 40, { note: 'menu' }), cta())
  return { regions, height: h }
}

const masthead = (c: Ctx): Built => {
  const w = Math.min(520, c.g.w)
  const x = c.g.x0 + (c.g.w - w) / 2
  return {
    regions: [
      reg('meta', c.g.x0, 20, Math.min(240, c.g.w / 2), 24, { note: 'date' }),
      reg('logo', x, 52, w, 64, { note: 'masthead' }),
      reg('nav', c.g.x0 + (c.g.w - Math.min(560, c.g.w)) / 2, 132, Math.min(560, c.g.w), 28),
    ],
    height: 184,
  }
}

// ---------- hero ----------

const hero: Record<string, Builder> = {
  centered: (c) => {
    const p = pad(c)
    const t = head(c, p, { align: 'center', eyebrow: c.rng.chance(0.5), body: true, ctas: c.rng.chance(0.5) ? 2 : 1 })
    const m = reg('media', c.g.x0, t.end + 48, c.g.w, mh(c, 380))
    return finish(c, [...t.regions, m], m.rect.y + m.rect.h)
  },
  split: (c) => {
    const p = pad(c)
    const [l, r] = c.g.split(0.5)
    const t = head(c, p, { area: l, eyebrow: true, body: true, ctas: 2, align: 'left' })
    const h = Math.max(t.end - p, mh(c, 360))
    return finish(c, [...t.regions, reg('media', r.x, p, r.w, h)], p + h)
  },
  asymmetric: (c) => {
    const p = pad(c)
    const [l, r] = c.g.split(0.4)
    const t = head(c, p, { area: l, eyebrow: c.rng.chance(0.5), body: true, ctas: 1, align: 'left' })
    const mhgt = mh(c, 440)
    const m = reg('media', r.x, p + 60, r.w, mhgt)
    return finish(c, [...t.regions, m], Math.max(t.end, m.rect.y + mhgt))
  },
  bleed: (c) => {
    const p = pad(c)
    const t = head(c, p, { align: 'left', body: true, ctas: 1, width: Math.min(c.g.w * 0.6, 900) })
    const m = reg('media', 0, t.end + 48, CANVAS_WIDTH, mh(c, 480), { note: 'full-bleed' })
    return finish(c, [...t.regions, m], m.rect.y + m.rect.h)
  },
  'type-only': (c) => {
    const p = pad(c)
    const hh = mh(c, 260)
    const heading = reg('heading', c.g.x0, p, c.g.w, hh, { level: 2, note: 'oversized' })
    const [, r] = c.g.split(0.4)
    const body = reg('body', r.x, p + hh + 32, r.w, 96)
    const cta = reg('cta', r.x, body.rect.y + 96 + 24, 168, 48, { note: 'primary' })
    return finish(c, [heading, body, cta], cta.rect.y + 48)
  },
  'media-first': (c) => {
    const p = pad(c)
    const [l, r] = c.g.split(0.55)
    const t = head(c, p, { area: r, eyebrow: true, body: true, ctas: 1, align: 'left' })
    const h = Math.max(t.end - p, mh(c, 380))
    return finish(c, [reg('media', l.x, p, l.w, h), ...t.regions], p + h)
  },
  poster: (c) => {
    const heading = reg('heading', c.g.x0, 48, c.g.w, 180, { level: 2, note: 'oversized' })
    const media = reg('media', c.g.x0, 260, c.g.w, 480)
    const cta = reg('cta', alignX(c, 200), 772, 200, 56, { note: 'primary' })
    return { regions: [heading, media, cta], height: 900 }
  },
  product: (c) => {
    const p = pad(c)
    const [l, r] = c.g.split(0.6)
    const mhgt = mh(c, 560)
    const regions: Region[] = [reg('media', l.x, p, l.w, mhgt)]
    let y = p
    regions.push(reg('heading', r.x, y, r.w, 110, { level: 2 }))
    y += 134
    regions.push(reg('stat', r.x, y, Math.min(r.w, 200), 56, { note: 'price' }))
    y += 80
    regions.push(reg('list', r.x, y, r.w, 120))
    y += 144
    regions.push(reg('cta', r.x, y, r.w, 56, { note: 'buy' }))
    return finish(c, regions, Math.max(p + mhgt, y + 56))
  },
}

// ---------- social proof / logos ----------

const logoRow = (c: Ctx, y: number, n: number, rows = 1) => {
  const per = Math.ceil(n / rows)
  return cells(c, y, n, 48, per, 'logo')
}

const logos: Record<string, Builder> = {
  row: (c) => {
    const p = pad(c)
    const t = head(c, p, { align: 'left', width: 360 })
    const l = logoRow(c, t.end + 32, count(c, 4, 8))
    return finish(c, [...t.regions, ...l.regions], l.end)
  },
  grid: (c) => {
    const p = pad(c)
    const t = head(c, p)
    const n = count(c, 4, 8) + (count(c, 4, 8) % 2)
    const l = logoRow(c, t.end + 32, Math.max(4, n - (n % 2)), 2)
    return finish(c, [...t.regions, ...l.regions], l.end)
  },
  strip: (c) => {
    const p = pad(c) / 2
    const t = head(c, p, { align: 'center', width: 420 })
    const l = logoRow(c, t.end + 24, count(c, 5, 7))
    return finish(c, [...t.regions, ...l.regions], l.end)
  },
}

// ---------- features ----------

const features: Record<string, Builder> = {
  cols: (c) => {
    const p = pad(c)
    const t = head(c, p)
    const n = count(c, 3, 4)
    const k = cells(c, t.end + 40, n, mh(c, 220), n)
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
  rows: (c) => {
    const p = pad(c)
    const t = head(c, p, { align: 'left', width: 560 })
    const area = areaOf(c, Math.round(c.g.w * 0.75), c.axis === 'right' ? 'right' : 'left')
    const k = stack(t.end + 40, count(c, 3, 5), 80, 'card', area, 12, 'icon-left row')
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
  pairs: (c) => {
    const p = pad(c)
    const t = head(c, p)
    const n = count(c, 4, 6)
    const k = cells(c, t.end + 40, n, mh(c, 160), 2)
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
}

// ---------- alternating features ----------

const alternatingRows = (c: Ctx, y: number, rows: number, mode: 'zigzag' | 'left') => {
  const regions: Region[] = []
  const rowH = mh(c, 300)
  const [a, b] = c.g.split(0.5)
  for (let i = 0; i < rows; i++) {
    const ry = y + i * (rowH + 40)
    const mediaLeft = mode === 'left' || i % 2 === 0
    const media = mediaLeft ? a : b
    const text = mediaLeft ? b : a
    regions.push(reg('media', media.x, ry, media.w, rowH))
    regions.push(reg('body', text.x, ry + rowH / 2 - 60, text.w, 96))
    regions.push(reg('link', text.x, ry + rowH / 2 + 60, Math.min(140, text.w), 28))
  }
  return { regions, end: y + rows * rowH + (rows - 1) * 40 }
}

const alternating: Record<string, Builder> = {
  zigzag: (c) => {
    const t = head(c, pad(c))
    const r = alternatingRows(c, t.end + 40, count(c, 2, 3), 'zigzag')
    return finish(c, [...t.regions, ...r.regions], r.end)
  },
  'all-left': (c) => {
    const t = head(c, pad(c))
    const r = alternatingRows(c, t.end + 40, count(c, 2, 3), 'left')
    return finish(c, [...t.regions, ...r.regions], r.end)
  },
  sticky: (c) => {
    const p = pad(c)
    const t = head(c, p)
    const [a, b] = c.g.split(0.45)
    const n = count(c, 3, 4)
    const y = t.end + 40
    const media = reg('media', a.x, y, a.w, mh(c, 440), { note: 'sticky' })
    const rows = stack(y, n, 120, 'body', b, 24)
    return finish(c, [...t.regions, media, ...rows.regions], Math.max(media.rect.y + media.rect.h, rows.end))
  },
}

// ---------- bento ----------

type BentoCell = [col: number, row: number, cs: number, rs: number]
const BENTO: Record<string, BentoCell[]> = {
  'one-dominant': [[0, 0, 2, 2], [2, 0, 1, 1], [3, 0, 1, 1], [2, 1, 1, 1], [3, 1, 1, 1], [0, 2, 2, 1], [2, 2, 2, 1]],
  'two-dominant': [[0, 0, 2, 2], [2, 0, 2, 1], [2, 1, 1, 1], [3, 1, 1, 1], [0, 2, 4, 1]],
  mixed: [[0, 0, 1, 1], [1, 0, 2, 1], [3, 0, 1, 2], [0, 1, 2, 1], [2, 1, 1, 1], [0, 2, 3, 1], [3, 2, 1, 1]],
}
const bento = (variant: string): Builder => (c) => {
  const p = pad(c)
  const t = head(c, p)
  const y = t.end + 40
  const unitH = mh(c, 180)
  const gap = Math.max(16, c.g.gutter)
  const unitW = (c.g.w - gap * 3) / 4
  const cellsOut = BENTO[variant].map(([col, row, cs, rs]) =>
    reg('card', c.g.x0 + col * (unitW + gap), y + row * (unitH + gap), cs * unitW + (cs - 1) * gap, rs * unitH + (rs - 1) * gap, {
      note: cs * rs > 1 ? 'large' : undefined,
    }),
  )
  return finish(c, [...t.regions, ...cellsOut], y + 3 * unitH + 2 * gap)
}

// ---------- steps ----------

const steps: Record<string, Builder> = {
  horizontal: (c) => {
    const t = head(c, pad(c))
    const k = cells(c, t.end + 40, count(c, 3, 5), mh(c, 180), 5, 'list', 'step')
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
  vertical: (c) => {
    const t = head(c, pad(c), { align: 'left', width: 560 })
    const area = areaOf(c, Math.round(c.g.w * 0.66), c.axis === 'right' ? 'right' : 'left')
    const k = stack(t.end + 40, count(c, 3, 5), 72, 'list', area, 16, 'step')
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
  numbered: (c) => {
    const t = head(c, pad(c))
    const k = cells(c, t.end + 40, count(c, 3, 4), mh(c, 200), 4, 'card', 'numbered')
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
}

// ---------- stats ----------

const stats: Record<string, Builder> = {
  row: (c) => {
    const t = head(c, pad(c))
    const k = cells(c, t.end + 40, count(c, 3, 4), 120, 4, 'stat')
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
  'with-quote': (c) => {
    const p = pad(c)
    const [a, b] = c.g.split(0.5)
    const t = head(c, p, { area: a, align: 'left' })
    const k = stack(t.end + 32, count(c, 2, 3), 100, 'stat', a, 16)
    const q = reg('quote', b.x, p, b.w, Math.max(240, k.end - p))
    return finish(c, [...t.regions, ...k.regions, q], Math.max(k.end, q.rect.y + q.rect.h))
  },
  oversized: (c) => {
    const p = pad(c)
    const t = head(c, p, { align: 'left', width: 520 })
    const [a, b] = c.g.split(0.6)
    const big = reg('stat', a.x, t.end + 32, a.w, mh(c, 280), { note: 'oversized' })
    const small = stack(big.rect.y, 2, Math.floor((big.rect.h - 16) / 2), 'stat', b, 16)
    return finish(c, [...t.regions, big, ...small.regions], big.rect.y + big.rect.h)
  },
}

// ---------- testimonials ----------

const testimonials: Record<string, Builder> = {
  single: (c) => {
    const t = head(c, pad(c))
    const area = areaOf(c, Math.round(c.g.w * 0.7), c.axis)
    const q = reg('quote', area.x, t.end + 40, area.w, mh(c, 220), { note: 'large' })
    const m = reg('meta', area.x, q.rect.y + q.rect.h + 16, Math.min(240, area.w), 24, { note: 'attribution' })
    return finish(c, [...t.regions, q, m], m.rect.y + 24)
  },
  grid: (c) => {
    const t = head(c, pad(c))
    const n = count(c, 3, 6)
    const k = cells(c, t.end + 40, n, mh(c, 170), n > 3 ? Math.ceil(n / 2) : n, 'quote')
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
  wall: (c) => {
    const t = head(c, pad(c))
    const y = t.end + 40
    const slots = c.g.groups(3)
    const heights = [
      [200, 260, 160],
      [150, 210, 250],
      [240, 170, 190],
    ]
    const regions: Region[] = []
    let end = y
    slots.forEach((s, i) => {
      let cy = y
      const hs = heights[(i + c.rng.int(3)) % 3]
      hs.forEach((h) => {
        regions.push(reg('quote', s.x, cy, s.w, h))
        cy += h + gapY(c)
      })
      end = Math.max(end, cy - gapY(c))
    })
    return finish(c, [...t.regions, ...regions], end)
  },
}

// ---------- pricing / comparison ----------

const pricing: Record<string, Builder> = {
  'featured-middle': (c) => {
    const t = head(c, pad(c))
    const n = count(c, 3, 3)
    const y = t.end + 56
    const slots = c.g.groups(n)
    const regions = slots.map((s, i) =>
      i === 1 ? reg('card', s.x, y - 24, s.w, 440, { note: 'featured' }) : reg('card', s.x, y, s.w, 392),
    )
    return finish(c, [...t.regions, ...regions], y + 416)
  },
  single: (c) => {
    const p = pad(c)
    const [a, b] = c.g.split(0.5)
    const t = head(c, p, { area: a, align: 'left', body: true })
    const card = reg('card', b.x, p, b.w, 420, { note: 'plan' })
    return finish(c, [...t.regions, card], Math.max(t.end, p + 420))
  },
  table: (c) => {
    const t = head(c, pad(c))
    const table = reg('list', c.g.x0, t.end + 40, c.g.w, mh(c, 340), { note: 'table' })
    const cta = reg('cta', alignX(c, 200), table.rect.y + table.rect.h + 32, 200, 48, { note: 'primary' })
    return finish(c, [...t.regions, table, cta], cta.rect.y + 48)
  },
}

const comparison: Record<string, Builder> = {
  versus: (c) => {
    const t = head(c, pad(c))
    const k = cells(c, t.end + 40, 2, mh(c, 320), 2, 'card', 'versus')
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
  matrix: (c) => {
    const t = head(c, pad(c))
    const table = reg('list', c.g.x0, t.end + 40, c.g.w, mh(c, 380), { note: 'table' })
    return finish(c, [...t.regions, table], table.rect.y + table.rect.h)
  },
}

// ---------- gallery / team / timeline ----------

const gallery: Record<string, Builder> = {
  uniform: (c) => {
    const t = head(c, pad(c))
    const n = count(c, 4, 12)
    const per = n <= 6 ? 3 : 4
    const k = cells(c, t.end + 40, n, mh(c, 180), per, 'media')
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
  masonry: (c) => {
    const t = head(c, pad(c))
    const y = t.end + 40
    const slots = c.g.groups(3)
    const patterns = [
      [260, 180, 220],
      [180, 260, 200],
      [220, 200, 240],
    ]
    const regions: Region[] = []
    let end = y
    slots.forEach((s, i) => {
      let cy = y
      patterns[i].forEach((h) => {
        regions.push(reg('media', s.x, cy, s.w, mh(c, h)))
        cy += mh(c, h) + gapY(c)
      })
      end = Math.max(end, cy - gapY(c))
    })
    return finish(c, [...t.regions, ...regions], end)
  },
  'large-thumbs': (c) => {
    const t = head(c, pad(c))
    const [a, b] = c.g.split(0.62)
    const y = t.end + 40
    const big = reg('media', a.x, y, a.w, mh(c, 440), { note: 'featured' })
    const th = cells(c, y, 4, Math.floor((mh(c, 440) - gapY(c)) / 2), 2, 'media', 'thumb', b)
    return finish(c, [...t.regions, big, ...th.regions], y + mh(c, 440))
  },
  strip: (c) => {
    const t = head(c, pad(c))
    const y = t.end + 40
    const n = count(c, 4, 6)
    const w = Math.floor((CANVAS_WIDTH - c.g.x0 - gapY(c) * (n - 1)) / (n - 0.3))
    const regions = Array.from({ length: n }, (_, i) => reg('media', c.g.x0 + i * (w + gapY(c)), y, Math.min(w, CANVAS_WIDTH - (c.g.x0 + i * (w + gapY(c)))), mh(c, 300)))
    return finish(c, [...t.regions, ...regions], y + mh(c, 300))
  },
}

const team: Record<string, Builder> = {
  grid: (c) => {
    const t = head(c, pad(c))
    const k = cells(c, t.end + 40, count(c, 4, 8), mh(c, 240), 4)
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
  list: (c) => {
    const t = head(c, pad(c), { align: 'left', width: 560 })
    const k = stack(t.end + 40, count(c, 3, 6), 80, 'card', areaOf(c, Math.round(c.g.w * 0.7), 'left'), 12, 'person row')
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
  founder: (c) => {
    const t = head(c, pad(c))
    const [a, b] = c.g.split(0.4)
    const y = t.end + 40
    const f = reg('card', a.x, y, a.w, mh(c, 400), { note: 'founder' })
    const k = cells(c, y, count(c, 2, 4), Math.floor((mh(c, 400) - gapY(c)) / 2), 2, 'card', undefined, b)
    return finish(c, [...t.regions, f, ...k.regions], y + mh(c, 400))
  },
}

const timeline: Record<string, Builder> = {
  vertical: (c) => {
    const t = head(c, pad(c), { align: 'left', width: 560 })
    const k = stack(t.end + 40, count(c, 4, 6), 64, 'list', areaOf(c, Math.round(c.g.w * 0.66), 'left'), 16, 'dated item')
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
  horizontal: (c) => {
    const t = head(c, pad(c))
    const k = cells(c, t.end + 40, count(c, 4, 5), 160, 5, 'list', 'dated item')
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
  alternating: (c) => {
    const t = head(c, pad(c))
    const [a, b] = c.g.split(0.5)
    const n = count(c, 3, 5)
    const y = t.end + 40
    const regions = Array.from({ length: n }, (_, i) => {
      const s = i % 2 === 0 ? a : b
      return reg('list', s.x, y + i * 88, s.w, 72, { note: 'dated item' })
    })
    return finish(c, [...t.regions, ...regions], y + n * 88 - 16)
  },
}

// ---------- faq ----------

const faq: Record<string, Builder> = {
  single: (c) => {
    const t = head(c, pad(c))
    const k = stack(t.end + 40, count(c, 4, 6), 56, 'list', areaOf(c, Math.round(c.g.w * 0.7), c.axis), 12, 'question')
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
  'two-columns': (c) => {
    const t = head(c, pad(c))
    const [a, b] = c.g.split(0.5)
    const n = count(c, 2, 3)
    const left = stack(t.end + 40, n, 56, 'list', a, 12, 'question')
    const right = stack(t.end + 40, n, 56, 'list', b, 12, 'question')
    return finish(c, [...t.regions, ...left.regions, ...right.regions], left.end)
  },
  grouped: (c) => {
    const p = pad(c)
    const [a, b] = c.g.split(0.33)
    const t = head(c, p, { area: a, align: 'left', body: true })
    const k = stack(p, count(c, 4, 6), 56, 'list', b, 12, 'question')
    return finish(c, [...t.regions, ...k.regions], Math.max(t.end, k.end))
  },
}

// ---------- content / blog ----------

const content: Record<string, Builder> = {
  manuscript: (c) => {
    const area = areaOf(c, Math.min(c.g.w, 760), c.axis === 'right' ? 'right' : c.axis)
    const t = head(c, pad(c), { area, align: 'left' })
    const body = reg('body', area.x, t.end + 32, area.w, mh(c, 320))
    return finish(c, [...t.regions, body], body.rect.y + body.rect.h)
  },
  sidebar: (c) => {
    const p = pad(c)
    const [a, b] = c.g.split(0.66)
    const t = head(c, p, { area: a, align: 'left' })
    const body = reg('body', a.x, t.end + 32, a.w, mh(c, 300))
    const media = reg('media', b.x, p, b.w, 220)
    const meta = reg('meta', b.x, p + 244, b.w, 56, { note: 'sidebar' })
    return finish(c, [...t.regions, body, media, meta], Math.max(body.rect.y + body.rect.h, p + 300))
  },
  'pull-quote': (c) => {
    const area = areaOf(c, Math.min(c.g.w, 760), c.axis === 'right' ? 'right' : c.axis)
    const t = head(c, pad(c), { area, align: 'left' })
    const b1 = reg('body', area.x, t.end + 32, area.w, 160)
    const q = reg('quote', c.g.x0 + (c.axis === 'right' ? 0 : c.g.w * 0.3), b1.rect.y + 192, c.g.w * 0.6, 140, { note: 'pull quote' })
    const b2 = reg('body', area.x, q.rect.y + 172, area.w, 160)
    return finish(c, [...t.regions, b1, q, b2], b2.rect.y + 160)
  },
}

const blog: Record<string, Builder> = {
  grid: (c) => {
    const t = head(c, pad(c))
    const n = count(c, 3, 6)
    const k = cells(c, t.end + 40, n, mh(c, 280), 3)
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
  list: (c) => {
    const t = head(c, pad(c), { align: 'left', width: 560 })
    const k = stack(t.end + 40, count(c, 3, 5), 120, 'card', areaOf(c, Math.round(c.g.w * 0.75), 'left'), 16, 'post row')
    return finish(c, [...t.regions, ...k.regions], k.end)
  },
  featured: (c) => {
    const t = head(c, pad(c))
    const [a, b] = c.g.split(0.55)
    const y = t.end + 40
    const f = reg('card', a.x, y, a.w, mh(c, 380), { note: 'featured' })
    const k = stack(y, count(c, 2, 3), Math.floor((mh(c, 380) - 2 * 16) / 3), 'card', b, 16)
    return finish(c, [...t.regions, f, ...k.regions], y + mh(c, 380))
  },
}

// ---------- contact / cta ----------

const contact: Record<string, Builder> = {
  'form-only': (c) => {
    const area = areaOf(c, Math.round(c.g.w * 0.5), c.axis)
    const t = head(c, pad(c), { area, body: true })
    const form = reg('form', area.x, t.end + 32, area.w, 300)
    return finish(c, [...t.regions, form], form.rect.y + 300)
  },
  split: (c) => {
    const p = pad(c)
    const [a, b] = c.g.split(0.45)
    const t = head(c, p, { area: a, align: 'left', body: true })
    const meta1 = reg('meta', a.x, t.end + 32, Math.min(a.w, 280), 28, { note: 'address' })
    const meta2 = reg('meta', a.x, t.end + 72, Math.min(a.w, 280), 28, { note: 'hours' })
    const form = reg('form', b.x, p, b.w, 360)
    return finish(c, [...t.regions, meta1, meta2, form], Math.max(meta2.rect.y + 28, p + 360))
  },
  'map-form': (c) => {
    const p = pad(c)
    const [a, b] = c.g.split(0.5)
    const t = head(c, p, { area: b, align: 'left', body: true })
    const map = reg('media', a.x, p, a.w, 400, { note: 'map' })
    const form = reg('form', b.x, t.end + 32, b.w, 260)
    return finish(c, [...t.regions, map, form], Math.max(p + 400, form.rect.y + 260))
  },
}

const cta: Record<string, Builder> = {
  centered: (c) => {
    const t = head(c, pad(c), { align: 'center', body: true, ctas: 1 })
    return finish(c, t.regions, t.end)
  },
  split: (c) => {
    const p = pad(c)
    const [a, b] = c.g.split(0.6)
    const t = head(c, p, { area: a, align: 'left', body: true })
    const button = reg('cta', b.x, p + 40, Math.min(b.w, 240), 56, { note: 'primary' })
    return finish(c, [...t.regions, button], Math.max(t.end, p + 96))
  },
  'full-bleed': (c) => {
    const band = reg('decor', 0, 0, CANVAS_WIDTH, 40, { note: 'full-bleed color' })
    const t = head(c, 40 + pad(c), { align: 'center', body: true, ctas: 1 })
    return finish(c, [band, ...t.regions], t.end)
  },
}

// ---------- footer ----------

const footer: Record<string, Builder> = {
  minimal: (c) => {
    const y = 48
    const right = c.g.x0 + c.g.w
    const regions = [
      reg('logo', c.g.x0, y, 120, 32),
      reg('nav', Math.max(c.g.x0 + 160, right - 420), y + 4, Math.min(420, c.g.w - 160), 24),
      reg('meta', c.g.x0, y + 64, Math.min(320, c.g.w), 24, { note: 'small print' }),
    ]
    return { regions, height: 160 }
  },
  fat: (c) => {
    const y = 64
    const n = count(c, 2, 5)
    const [a, b] = c.g.split(0.3)
    const cols = cells(c, y, n, 160, n, 'nav', 'link column', b)
    const regions = [
      reg('logo', a.x, y, Math.min(a.w, 140), 36),
      reg('form', a.x, y + 64, a.w, 96, { note: 'newsletter' }),
      ...cols.regions,
      reg('meta', c.g.x0, y + 208, Math.min(360, c.g.w), 24, { note: 'small print' }),
    ]
    return { regions, height: y + 208 + 24 + 48 }
  },
  wordmark: (c) => {
    const regions = [
      reg('nav', c.g.x0, 48, Math.min(420, c.g.w), 24),
      reg('logo', c.g.x0, 104, c.g.w, mh(c, 200), { note: 'oversized wordmark' }),
      reg('meta', c.g.x0, 104 + mh(c, 200) + 24, Math.min(320, c.g.w), 24, { note: 'small print' }),
    ]
    return { regions, height: 104 + mh(c, 200) + 24 + 24 + 48 }
  },
}

/** All builders by section id and variant. Data (layout.json) must list exactly these variants. */
export const BUILDERS: Record<string, Record<string, Builder>> = {
  nav: { left: navBar('left'), center: navBar('center'), split: navBar('split'), hidden: navBar('hidden'), masthead },
  hero,
  logos,
  features,
  alternating,
  bento: { 'one-dominant': bento('one-dominant'), 'two-dominant': bento('two-dominant'), mixed: bento('mixed') },
  steps,
  stats,
  testimonials,
  pricing,
  comparison,
  gallery,
  team,
  timeline,
  faq,
  content,
  blog,
  contact,
  cta,
  footer,
}

/** Variants only a specific page archetype uses; random picks skip them. */
export const RESERVED_VARIANTS: Record<string, string[]> = {
  hero: ['poster', 'product'],
  nav: ['masthead'],
}
