import { useId } from 'react'
import type { Layout, Region, ShapeChoice, SlotRole } from '../generator/types'

const LABEL_GUTTER = 176
const FONT = 20
const CONTAINERS: readonly SlotRole[] = ['card', 'form', 'quote', 'stat', 'media', 'list']

function radiusFor(shape: ShapeChoice, region: Region): number {
  const { w, h } = region.rect
  const cap = Math.min(w, h) / 2
  const isContainer = CONTAINERS.includes(region.role)
  switch (shape.radius) {
    case 'sharp':
      return 0
    case 'subtle':
      return Math.min(6, cap)
    case 'round':
      return Math.min(20, cap)
    case 'pill':
      return region.role === 'cta' || region.role === 'logo' ? cap : Math.min(24, cap)
    case 'mixed':
      return region.role === 'cta' ? cap : isContainer ? 0 : Math.min(4, cap)
  }
}

const STROKE: Record<ShapeChoice['border'], number> = { none: 1, hairline: 1, regular: 2, thick: 4 }

/** Short label that fits the box; the full role is in the accessible list. */
function labelFor(region: Region): string {
  const base = region.role === 'heading' ? `h${region.level ?? 2}` : region.role
  const text = region.note ? `${base} · ${region.note}` : base
  const maxChars = Math.floor((region.rect.w - 16) / (FONT * 0.58))
  if (maxChars < 2) return ''
  return text.length <= maxChars ? text : `${text.slice(0, Math.max(1, maxChars - 1))}…`
}

function Marks({ region }: { region: Region }) {
  const { x, y, w, h } = region.rect
  switch (region.role) {
    case 'media':
      return (
        <g className="wf-mark">
          <line x1={x} y1={y} x2={x + w} y2={y + h} />
          <line x1={x + w} y1={y} x2={x} y2={y + h} />
        </g>
      )
    case 'heading': {
      const bar = Math.min(h > 100 ? 30 : 14, h / 3)
      const lines = h > 100 ? 2 : 1
      return (
        <g className="wf-bar">
          {Array.from({ length: lines }, (_, i) => (
            <rect key={i} x={x + 8} y={y + h - 12 - bar - i * (bar + 10)} width={(w - 16) * (i ? 0.6 : 0.9)} height={bar} />
          ))}
        </g>
      )
    }
    case 'body':
      return (
        <g className="wf-line">
          {[0, 1, 2].map((i) => (
            <line key={i} x1={x + 8} x2={x + (w - 8) * (i === 2 ? 0.6 : 1)} y1={y + h - 12 - i * 14} y2={y + h - 12 - i * 14} />
          ))}
        </g>
      )
    default:
      return null
  }
}

/** A wireframe drawn from Layout data. Reads data only; makes no decisions. */
export function WireframeView({ layout, shape, compact = false }: { layout: Layout; shape: ShapeChoice; compact?: boolean }) {
  const id = useId()
  const title = `Wireframe of a ${layout.archetype.label.toLowerCase()} page with ${layout.sections.length} section${layout.sections.length === 1 ? '' : 's'}`
  const stroke = STROKE[shape.border]
  const faint = shape.border === 'none' ? 0.45 : 1

  return (
    <svg
      className={compact ? 'wireframe compact' : 'wireframe'}
      viewBox={`${-LABEL_GUTTER} 0 ${layout.width + LABEL_GUTTER + 16} ${layout.height}`}
      role="img"
      aria-labelledby={`${id}-t`}
      style={{ aspectRatio: `${layout.width + LABEL_GUTTER + 16} / ${layout.height}` }}
    >
      <title id={`${id}-t`}>{title}</title>
      <rect className="wf-page" x={0} y={0} width={layout.width} height={layout.height} />
      {layout.sections.map((s, i) => (
        <g key={`${s.type}-${i}`} className={s.stretch ? 'wf-section wf-stretch' : 'wf-section'}>
          <rect className="wf-band" x={0} y={s.rect.y} width={layout.width} height={s.rect.h} />
          {i > 0 && <line className="wf-sep" x1={-LABEL_GUTTER} x2={layout.width} y1={s.rect.y} y2={s.rect.y} />}
          <text className="wf-section-name" x={-LABEL_GUTTER + 6} y={s.rect.y + 30} fontSize={FONT - 2}>
            {s.name}
          </text>
          <text className="wf-section-meta" x={-LABEL_GUTTER + 6} y={s.rect.y + 54} fontSize={FONT - 4}>
            {s.variant}
          </text>
          {(s.stretch || s.added) && (
            <text className="wf-section-meta" x={-LABEL_GUTTER + 6} y={s.rect.y + 76} fontSize={FONT - 4}>
              {s.stretch ? 'stretch' : 'added: CTA'}
            </text>
          )}
          {s.regions.map((r, j) => {
            const rx = radiusFor(shape, r)
            const { x, y, w, h } = r.rect
            const isContainer = CONTAINERS.includes(r.role) || r.role === 'cta'
            const label = labelFor(r)
            return (
              <g key={j} className={`wf-region wf-${r.role}`}>
                {isContainer && shape.depth === 'hard-offset' && (
                  <rect className="wf-shadow-hard" x={x + 6} y={y + 6} width={w} height={h} rx={rx} />
                )}
                {isContainer && shape.depth === 'soft' && (
                  <rect className="wf-shadow-soft" x={x} y={y + 5} width={w} height={h} rx={rx} />
                )}
                {isContainer && shape.depth === 'layered' && (
                  <>
                    <rect className="wf-shadow-layer" x={x + 8} y={y + 8} width={w} height={h} rx={rx} />
                    <rect className="wf-shadow-layer" x={x + 4} y={y + 4} width={w} height={h} rx={rx} />
                  </>
                )}
                <rect className="wf-box" x={x} y={y} width={w} height={h} rx={rx} strokeWidth={stroke} strokeOpacity={faint} />
                <Marks region={r} />
                {label && (
                  <text className="wf-label" x={x + 8} y={y + FONT + 2} fontSize={FONT}>
                    {label}
                  </text>
                )}
              </g>
            )
          })}
        </g>
      ))}
    </svg>
  )
}

/** Screen-reader view of the same data, since the SVG is one image to assistive tech. */
export function WireframeOutline({ layout }: { layout: Layout }) {
  return (
    <ol className="visually-hidden">
      {layout.sections.map((s, i) => (
        <li key={i}>
          {s.name}, {s.variant}
          {s.stretch ? ', stretch' : ''}: {s.regions.map((r) => r.role).join(', ')}
        </li>
      ))}
    </ol>
  )
}
