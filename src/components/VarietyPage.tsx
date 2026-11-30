import { useMemo } from 'react'
import { data } from '../data'
import { generate } from '../generator/generate'
import { MAX_ADJACENT_SAME_LEAD, MIN_DISTINCT_COMBOS, MIN_DISTINCT_LEADS, batchSeeds, varietyReport } from '../lib/variety'
import { navigate } from '../lib/useSearch'
import { searchForSeed } from '../lib/seed'
import { WireframeView } from './WireframeView'

/**
 * Dev-only: 12 seeds side by side, to judge whether spins look different.
 * Open it with `?dev=variety` (optional `&prefix=` and `&batch=`). Not part of the production build.
 */
export default function VarietyPage({ search }: { search: string }) {
  const params = new URLSearchParams(search)
  const prefix = params.get('prefix')?.trim() || 'variety'
  const batch = Math.max(1, Number.parseInt(params.get('batch') ?? '1', 10) || 1)

  const briefs = useMemo(() => batchSeeds(prefix, batch).map((s) => generate(s, data)), [prefix, batch])
  const report = useMemo(() => varietyReport(briefs), [briefs])

  const go = (nextBatch: number, nextPrefix = prefix) => {
    const p = new URLSearchParams({ dev: 'variety', prefix: nextPrefix, batch: String(nextBatch) })
    navigate(`?${p.toString()}`)
  }

  return (
    <main>
      <h2>Variety check</h2>
      <p className="muted">
        12 seeds side by side ({prefix}-{batch}-1 to {prefix}-{batch}-12). Dev only.
      </p>

      <div className="toolbar">
        <button type="button" className="button" onClick={() => go(batch - 1)} disabled={batch <= 1}>
          Previous batch
        </button>
        <button type="button" className="button primary" onClick={() => go(batch + 1)}>
          Next batch
        </button>
        <form
          className="seed-form"
          action={(f) => go(1, String(f.get('prefix') ?? '').trim() || 'variety')}
          key={prefix}
        >
          <label htmlFor="prefix">Seed prefix</label>
          <input id="prefix" name="prefix" type="text" defaultValue={prefix} autoComplete="off" />
          <button type="submit" className="button">
            Use prefix
          </button>
        </form>
      </div>

      <section aria-labelledby="h-report" className={report.passes ? 'report pass' : 'report fail'}>
        <h3 id="h-report">{report.passes ? 'Passes the variety check' : 'Fails the variety check'}</h3>
        <ul>
          <li>
            {report.combos} distinct archetype + grid combinations (need {MIN_DISTINCT_COMBOS}), {report.archetypes} page
            archetypes
          </li>
          <li>
            {report.leadVariants} distinct lead sections (need {MIN_DISTINCT_LEADS})
          </li>
          <li>
            {report.adjacentSameHero} neighbouring pairs share a lead (allowed {MAX_ADJACENT_SAME_LEAD})
          </li>
        </ul>
      </section>

      <ol className="variety-grid">
        {briefs.map((b) => (
          <li key={b.seed}>
            <article>
              <h3>
                <a href={`${window.location.pathname}${searchForSeed(b.seed)}`}>{b.seed}</a>
              </h3>
              <p className="muted">
                {b.layout.archetype.label} · {b.timeBox.label} · {b.goal.label}
              </p>
              <p className="muted">{b.layout.gridLabel}</p>
              <p className="muted">
                {b.layout.sections.length} sections
                {b.layout.breakOperators.length ? ` · ${b.layout.breakOperators.join(', ')}` : ''} · {b.shape.radius}
                {b.shape.namedStyle ? ` · ${b.shape.namedStyle.name}` : ''}
              </p>
              <div className="variety-wf">
                <WireframeView layout={b.layout} shape={b.shape} compact />
              </div>
            </article>
          </li>
        ))}
      </ol>
    </main>
  )
}
