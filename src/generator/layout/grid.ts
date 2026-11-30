import type { Rng } from '../../lib/prng'
import type { Axis, GridSpec, GridType, LayoutData, ResolvedOverrides, Spacing } from '../types'

export const CANVAS_WIDTH = 1440
/** Narrowest column track we allow; narrower ones make unreadable regions. */
export const MIN_TRACK = 56
const MANUSCRIPT_MEASURE = 760

const SPACINGS: readonly Spacing[] = ['tight', 'regular', 'wide']
const AXES: readonly Axis[] = ['left', 'center', 'right']

/** Draw the grid. Always draws in the same order so overrides never shift later choices. */
export function genGridSpec(rng: Rng, data: LayoutData, overrides: ResolvedOverrides): GridSpec {
  const type = rng.weighted(
    data.grid.types.map((t) => t.id),
    data.grid.types.map((t) => t.weight),
  )
  const columnsDrawn = rng.pick(data.grid.columns)
  const ratioDrawn = rng.pick(data.grid.ratios)
  const rowsDrawn = 2 + rng.int(7)
  let gutter = rng.weighted(SPACINGS, [1, 2, 1])
  let margin = rng.weighted(SPACINGS, [1, 2, 1])
  const axisDrawn = rng.weighted(AXES, [4, 3, 1])

  const axis = overrides['layout.axis'] ?? axisDrawn
  let columns = type === 'manuscript' ? 1 : columnsDrawn
  const ratio = type === 'asymmetric' ? ratioDrawn : null
  const rows = type === 'modular' ? rowsDrawn : 0

  let tracks = computeTracks(type, columns, ratio, gutter, margin)
  // Tighten until every column is wide enough to hold a readable region.
  while (Math.min(...tracks) < MIN_TRACK) {
    if (gutter !== 'tight') gutter = SPACINGS[SPACINGS.indexOf(gutter) - 1]
    else if (margin !== 'tight') margin = SPACINGS[SPACINGS.indexOf(margin) - 1]
    else columns = Math.max(4, columns - 1)
    tracks = computeTracks(type, columns, ratio, gutter, margin)
    if (columns === 4 && gutter === 'tight' && margin === 'tight') break
  }

  return { type, columns, ratio, rows, gutter, margin, axis, tracks }
}

const gutterPx = { tight: 8, regular: 24, wide: 48 } as const
const marginPx = { tight: 32, regular: 80, wide: 160 } as const

function computeTracks(
  type: GridType,
  columns: number,
  ratio: [number, number] | null,
  gutter: Spacing,
  margin: Spacing,
): number[] {
  const contentW = CANVAS_WIDTH - 2 * marginPx[margin]
  if (type === 'manuscript') return [Math.min(contentW, MANUSCRIPT_MEASURE)]
  const available = contentW - gutterPx[gutter] * (columns - 1)
  const weights = Array.from({ length: columns }, (_, i) => (ratio ? ratio[i % 2] : 1))
  const total = weights.reduce((a, b) => a + b, 0)
  return weights.map((w) => Math.round((available * w) / total))
}

export function gridLabel(spec: GridSpec): string {
  const kind =
    spec.type === 'manuscript'
      ? 'manuscript, single column'
      : `${spec.columns}-column ${spec.type}${spec.rows ? `, ${spec.rows} rows` : ''}`
  const ratio = spec.ratio ? `, ${spec.ratio[0]}:${spec.ratio[1]}` : ''
  return `${kind}${ratio}, ${spec.margin} margins, ${spec.gutter} gutters, ${spec.axis} axis`
}

/** Geometry helpers over a GridSpec. */
export interface Geo {
  spec: GridSpec
  /** Left edge and width of the content area. */
  x0: number
  w: number
  gutter: number
  cols: number
  /** Left edge of column i. */
  colX(i: number): number
  /** Rect spanning n columns from column i (clamped to the grid). */
  span(i: number, n: number): { x: number; w: number }
  /** Split the content into two parts near the given left fraction, snapped to columns. */
  split(leftFraction: number): [{ x: number; w: number }, { x: number; w: number }]
  /** Divide the columns into n contiguous groups, as evenly as possible. Falls back to equal widths. */
  groups(n: number): { x: number; w: number }[]
}

export function makeGeo(spec: GridSpec): Geo {
  const gutter = gutterPx[spec.gutter]
  const margin = marginPx[spec.margin]
  const cols = spec.tracks.length
  const w =
    spec.type === 'manuscript'
      ? spec.tracks[0]
      : spec.tracks.reduce((a, b) => a + b, 0) + gutter * (cols - 1)
  const x0 =
    spec.type === 'manuscript'
      ? spec.axis === 'center'
        ? Math.round((CANVAS_WIDTH - w) / 2)
        : spec.axis === 'right'
          ? CANVAS_WIDTH - margin - w
          : margin
      : margin

  const colX = (i: number) => x0 + spec.tracks.slice(0, i).reduce((a, b) => a + b, 0) + gutter * i
  const span = (i: number, n: number) => {
    const start = Math.min(Math.max(i, 0), cols - 1)
    const count = Math.max(1, Math.min(n, cols - start))
    const width = spec.tracks.slice(start, start + count).reduce((a, b) => a + b, 0) + gutter * (count - 1)
    return { x: colX(start), w: width }
  }
  const equal = (n: number) => {
    const cell = Math.floor((w - gutter * (n - 1)) / n)
    return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (cell + gutter), w: cell }))
  }
  const groups = (n: number) => {
    if (n < 1) return []
    if (cols < n * 2 - 1 || cols === 1) return equal(n)
    const base = Math.floor(cols / n)
    const extra = cols % n
    const out: { x: number; w: number }[] = []
    let start = 0
    for (let i = 0; i < n; i++) {
      const size = base + (i < extra ? 1 : 0)
      out.push(span(start, size))
      start += size
    }
    return out
  }
  const split = (f: number): [{ x: number; w: number }, { x: number; w: number }] => {
    if (cols < 3) {
      const a = Math.floor((w - gutter) * f)
      return [
        { x: x0, w: a },
        { x: x0 + a + gutter, w: w - gutter - a },
      ]
    }
    const k = Math.min(cols - 1, Math.max(1, Math.round(cols * f)))
    return [span(0, k), span(k, cols - k)]
  }

  return { spec, x0, w, gutter, cols, colX, span, split, groups }
}
