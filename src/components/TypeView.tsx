import { useEffect, type CSSProperties } from 'react'
import { genericFamily, googleFontsUrl, SCALE_NAMES } from '../generator/type'
import type { Brief, FontCategory } from '../generator/types'

const TRACKING: Record<Brief['type']['tracking'], string> = {
  tight: '-0.02em',
  normal: '0',
  wide: '0.08em',
}
const CASE: Record<Brief['type']['headingCase'], CSSProperties['textTransform']> = {
  sentence: 'none',
  upper: 'uppercase',
  lower: 'lowercase',
}
const STRATEGY_LABELS: Record<Brief['type']['strategy'], string> = {
  single: 'single family',
  'classification-contrast': 'classification contrast',
  'display-neutral': 'display + neutral',
  'mono-accent': 'mono accent',
}

const stack = (family: string, category: FontCategory) => `"${family}", ${genericFamily(category)}`

/**
 * Loads only the two chosen families (the one allowed runtime network call)
 * and renders the brief's heading and sample text in them.
 */
export function TypeView({ brief }: { brief: Brief }) {
  const { type } = brief
  const url = googleFontsUrl(type)

  useEffect(() => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = url
    document.head.append(link)
    return () => link.remove()
  }, [url])

  const heading: CSSProperties = {
    fontFamily: stack(type.headingFamily, type.headingCategory),
    fontWeight: type.headingWeight,
    textTransform: CASE[type.headingCase],
    letterSpacing: TRACKING[type.tracking],
  }
  const body: CSSProperties = { fontFamily: stack(type.bodyFamily, type.bodyCategory) }

  // Type scale from a 16px base: body, h3, h2, h1.
  const size = (step: number) => `${(16 * type.scaleRatio ** step).toFixed(1)}px`
  const steps = [
    { label: 'h1', step: 3 },
    { label: 'h2', step: 2 },
    { label: 'h3', step: 1 },
    { label: 'body', step: 0 },
  ]

  return (
    <section aria-labelledby="h-type">
      <h3 id="h-type">Typography</h3>
      <p className="muted">
        {STRATEGY_LABELS[type.strategy]} · scale {type.scaleRatio} ({SCALE_NAMES[type.scaleRatio]}) · weight{' '}
        {type.headingWeight} · {type.headingCase} case · {type.tracking} tracking
      </p>
      <dl>
        <div>
          <dt>Heading font</dt>
          <dd>
            {type.headingFamily} <span className="muted">({type.headingCategory})</span>
          </dd>
        </div>
        <div>
          <dt>Body font</dt>
          <dd>
            {type.bodyFamily} <span className="muted">({type.bodyCategory})</span>
          </dd>
        </div>
      </dl>

      <div className="type-preview">
        <p className="type-h" style={{ ...heading, fontSize: size(3) }}>
          {brief.client.name}
        </p>
        <p style={{ ...body, fontSize: size(1) }}>{brief.voice.sampleLine}</p>
        <p style={{ ...body, fontSize: size(0) }}>
          The quick brown fox jumps over the lazy dog. Body text should stay easy to read at length, so this
          paragraph shows how {type.bodyFamily} behaves in a few lines of running copy.
        </p>
      </div>

      <table className="scale">
        <caption className="visually-hidden">Type scale from a 16 pixel base</caption>
        <thead>
          <tr>
            <th scope="col">Level</th>
            <th scope="col">Size</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((s) => (
            <tr key={s.label}>
              <th scope="row">{s.label}</th>
              <td>{size(s.step)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
