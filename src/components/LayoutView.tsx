import type { Brief } from '../generator/types'
import { WireframeOutline, WireframeView } from './WireframeView'

const OPERATOR_LABELS: Record<string, string> = {
  'drop-hero': 'hero dropped',
  reorder: 'late section moved up',
  repeat: 'section repeated with a variant',
  'invert-density': 'density inverted',
}

/** Shape language and the procedural wireframe. */
export function LayoutView({ brief }: { brief: Brief }) {
  const { layout, shape } = brief
  const timeBox = layout.timeBox
  const content = layout.sections.filter((s) => s.type !== 'nav' && s.type !== 'footer')
  const stretch = content.filter((s) => s.stretch).length

  return (
    <>
      <section aria-labelledby="h-shape">
        <h3 id="h-shape">Shape and visual language</h3>
        {shape.namedStyle && (
          <p className="note">
            <strong>Named style: {shape.namedStyle.name}.</strong> {shape.namedStyle.traits}.
          </p>
        )}
        <dl>
          {(
            [
              ['Corner radius', shape.radius],
              ['Border', shape.border],
              ['Depth', shape.depth],
              ['Motif', shape.motif],
              ['Imagery', shape.imagery],
              ['Icons', shape.icons],
              ['Texture', shape.texture],
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="h-layout">
        <h3 id="h-layout">Page layout</h3>
        <p>
          <strong>{layout.archetype.label}</strong>. {layout.gridLabel}.
        </p>
        <p className="muted">
          {layout.sections.length} sections, {layout.density} density
          {layout.breakOperators.length > 0
            ? `, breaks: ${layout.breakOperators.map((o) => OPERATOR_LABELS[o] ?? o).join(', ')}`
            : ', no break operators'}
          . {stretch > 0 ? `${content.length - stretch} core and ${stretch} stretch (beyond the ${timeBox.label} box).` : 'All sections fit the time box.'}
        </p>
        <div className="wireframe-scroll" tabIndex={0} aria-label="Wireframe, scrollable">
          <WireframeView layout={layout} shape={shape} />
        </div>
        <WireframeOutline layout={layout} />
        <p className="muted wf-note">
          A visual prompt, not a starting codebase. Desktop only: adapting it to smaller screens is part of the job.
        </p>
      </section>
    </>
  )
}
