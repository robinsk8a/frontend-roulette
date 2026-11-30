import { lazy, Suspense, useMemo } from 'react'
import { BriefView } from './components/BriefView'
import { CopyButton } from './components/CopyButton'
import { data } from './data'
import { generate } from './generator/generate'
import { locksFromSearch } from './lib/locks'
import { briefToMarkdown } from './lib/markdown'
import { randomSeed, seedFromSearch, withSeed } from './lib/seed'
import { navigate, useSearch } from './lib/useSearch'

/** Dev-only variety page; the condition is replaced at build time, so it never ships. */
const VarietyPage = import.meta.env.DEV ? lazy(() => import('./components/VarietyPage')) : null

export default function App() {
  const search = useSearch()
  const brief = useMemo(
    () => generate(seedFromSearch(search), data, locksFromSearch(search)),
    [search],
  )

  const showVariety = VarietyPage !== null && new URLSearchParams(search).get('dev') === 'variety'

  const spin = () => navigate(withSeed(search, randomSeed()))

  function applySeed(formData: FormData) {
    const typed = String(formData.get('seed') ?? '').trim()
    if (typed && typed !== brief.seed) navigate(withSeed(search, typed))
  }

  const link = () => `${window.location.origin}${window.location.pathname}${withSeed(search, brief.seed)}`

  if (showVariety && VarietyPage) {
    return (
      <Suspense fallback={<p>Loading…</p>}>
        <VarietyPage search={search} />
      </Suspense>
    )
  }

  return (
    <>
      <a className="skip" href="#brief">
        Skip to the brief
      </a>
      <header className="app-head">
        <h1>Frontend Roulette</h1>
        <p className="muted">A random brief to start a small frontend project.</p>
      </header>

      <main>
        <div className="toolbar">
          <button type="button" className="button primary" onClick={spin}>
            Spin
          </button>
          {/* Keyed by seed so the field resets whenever the brief changes. */}
          <form key={brief.seed} action={applySeed} className="seed-form">
            <label htmlFor="seed">Seed</label>
            <input id="seed" name="seed" type="text" defaultValue={brief.seed} autoComplete="off" spellCheck={false} />
            <button type="submit" className="button">
              Use seed
            </button>
          </form>
          <CopyButton getText={() => briefToMarkdown(brief, link())}>Copy as Markdown</CopyButton>
        </div>

        {/* Announces each new brief to screen readers. */}
        <p className="visually-hidden" role="status">
          New brief: {brief.client.name}, {brief.client.niche}.
        </p>

        <div id="brief" tabIndex={-1}>
          <BriefView brief={brief} />
        </div>
      </main>
    </>
  )
}
