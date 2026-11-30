// Builds src/data/fonts.json from Google Fonts' public metadata (no API key).
// Run: pnpm fonts:snapshot. The result is committed; the app never calls this endpoint.
//
// The endpoint is the one fonts.google.com itself uses. It is not a documented API,
// so this script checks the response shape and fails loudly if it ever changes.
import { writeFileSync } from 'node:fs'

const SOURCE = 'https://fonts.google.com/metadata/fonts'
const OUT = new URL('../src/data/fonts.json', import.meta.url)

const CATEGORIES = {
  'Sans Serif': 'sans-serif',
  Serif: 'serif',
  Monospace: 'monospace',
  Display: 'display',
  Handwriting: 'handwriting',
}

const res = await fetch(SOURCE, { headers: { 'user-agent': 'frontend-roulette-snapshot' } })
if (!res.ok) throw new Error(`Fetch failed: ${res.status}`)
const list = (await res.json()).familyMetadataList
if (!Array.isArray(list) || list.length < 1000) throw new Error('Unexpected metadata shape')

const weightsOf = (f) => {
  const weights = new Set()
  for (const key of Object.keys(f.fonts ?? {})) if (/^\d+$/.test(key)) weights.add(Number(key))
  const wght = (f.axes ?? []).find((a) => a.tag === 'wght')
  if (wght) for (let w = 100; w <= 900; w += 100) if (w >= wght.min && w <= wght.max) weights.add(w)
  return [...weights].sort((a, b) => a - b)
}

const families = list
  .filter((f) => CATEGORIES[f.category])
  .filter((f) => f.subsets?.includes('latin'))
  .filter((f) => !f.primaryScript || f.primaryScript === 'Latn')
  .filter((f) => !(f.classifications ?? []).includes('Symbols'))
  .filter((f) => !/emoji|barcode|icons?$/i.test(f.family))
  .map((f) => ({ family: f.family, category: CATEGORIES[f.category], popularity: f.popularity, weights: weightsOf(f) }))
  .filter((f) => f.weights.length > 0)
  .sort((a, b) => a.popularity - b.popularity || a.family.localeCompare(b.family))
  .map(({ family, category, weights }, i) => ({ family, category, rank: i + 1, weights }))

const lines = families.map((f) => `    ${JSON.stringify(f)}`).join(',\n')
const body = `{\n  "source": "${SOURCE}",\n  "fetchedAt": "${new Date().toISOString().slice(0, 10)}",\n  "families": [\n${lines}\n  ]\n}\n`
writeFileSync(OUT, body)

const byCat = {}
for (const f of families) byCat[f.category] = (byCat[f.category] ?? 0) + 1
console.log(`Wrote ${families.length} families`, byCat)
