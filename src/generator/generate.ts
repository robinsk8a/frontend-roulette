import { dimensionRng, type Rng } from '../lib/prng'
import { genLayout } from './layout/layout'
import { genPalette } from './palette'
import { genShape } from './shape'
import { genType } from './type'
import {
  DIMENSIONS,
  type Brief,
  type Client,
  type Data,
  type Dimension,
  type Layout,
  type LayoutRecipe,
  type Locks,
  type Personality,
  type ResolvedOverrides,
  type TimeBox,
  type Tone,
  type ToneDimension,
  type ToneValue,
  type Twist,
  type Voice,
} from './types'

/** All keys a twist may override. A typo in twists.json fails the data test. */
export const OVERRIDE_KEYS = [
  'palette.theme',
  'palette.accentCount',
  'palette.harmony',
  'type.strategy',
  'type.headingCase',
  'shape.radius',
  'shape.imagery',
  'shape.namedStyle',
  'layout.axis',
  'layout.archetype',
] as const

export const TONE_DIMENSIONS: readonly ToneDimension[] = [
  'funnySerious',
  'formalCasual',
  'respectfulIrreverent',
  'enthusiasticMatterOfFact',
]

const TONE_VALUES: readonly ToneValue[] = [-1, 0, 1]

/**
 * Pure: same seed, data and locks in, same Brief out.
 *
 * Generation order (dependencies only flow forward):
 *   twist -> timeBox -> goal -> personality -> client -> voice (derived) -> palette -> type -> shape -> layout
 * The client's name needs the archetype, so personality comes before client.
 * Each dimension draws from its own stream, and a locked dimension keeps its
 * resolved value, so nothing upstream can change it.
 */
export function generate(seed: string, data: Data, locks: Locks = {}): Brief {
  const twist = locks.twist ?? genTwist(dimensionRng(seed, 'twist'), data)
  const drawnTimeBox = locks.timeBox ?? dimensionRng(seed, 'timeBox').weighted(data.timeBoxes, weights(data.timeBoxes))
  const timeBox: TimeBox = {
    id: drawnTimeBox.id,
    label: drawnTimeBox.label,
    minutes: drawnTimeBox.minutes,
    maxSections: drawnTimeBox.maxSections,
  }
  const goal = locks.goal ?? dimensionRng(seed, 'goal').pick(data.goals)
  const personality = locks.personality ?? genPersonality(dimensionRng(seed, 'personality'), data)
  const client = locks.client ?? genClient(dimensionRng(seed, 'client'), data, personality)
  const voice = genVoice(dimensionRng(seed, 'voice'), data, personality, client, goal.label)
  const palette = locks.palette ?? genPalette(dimensionRng(seed, 'palette'), twist.overrides)
  const type = locks.type ?? genType(dimensionRng(seed, 'type'), data.fonts, twist.overrides)
  const shape = locks.shape ?? genShape(dimensionRng(seed, 'shape'), data, personality, twist.overrides)
  const layout = resolveLayout(locks.layout, { seed, goal: { id: goal.id, label: goal.label }, timeBox, overrides: twist.overrides }, data)

  return {
    seed,
    dataVersion: data.version,
    locked: DIMENSIONS.filter((d): d is Dimension => locks[d] !== undefined),
    twist,
    timeBox,
    goal: { id: goal.id, label: goal.label },
    personality,
    client,
    voice,
    palette,
    type,
    shape,
    layout,
  }
}

/**
 * A layout lock carries only the recipe (seed, goal, time box, overrides) and is
 * regenerated from it, so it stays tiny in the URL but reproduces the same layout.
 */
function resolveLayout(lock: Locks['layout'], fresh: LayoutRecipe, data: Data): Layout {
  if (lock && 'sections' in lock) return lock
  const recipe = lock ? lock.recipe : fresh
  return {
    ...genLayout(dimensionRng(recipe.seed, 'layout'), data.layout, {
      goal: recipe.goal,
      timeBox: recipe.timeBox,
      overrides: recipe.overrides,
    }),
    recipe,
  }
}

function weights(items: readonly { weight?: number }[]): number[] {
  return items.map((i) => i.weight ?? 1)
}

function genTwist(rng: Rng, data: Data): Twist {
  const def = rng.weighted(data.twists, weights(data.twists))
  const overrides: Record<string, string | number> = { ...def.overrides }
  if (overrides['shape.namedStyle'] === 'roll') {
    overrides['shape.namedStyle'] = rng.pick(data.namedStyles).id
  }
  return { id: def.id, label: def.label, tip: def.tip, overrides: overrides as ResolvedOverrides }
}

function genPersonality(rng: Rng, data: Data): Personality {
  const a = rng.pick(data.archetypes)
  const tone = {} as Tone
  for (const dim of TONE_DIMENSIONS) tone[dim] = rng.pick(TONE_VALUES)

  // Words that fit every position they specify; fall back to partial fits, then anything.
  const fits = (w: Data['toneWords'][number], all: boolean) => {
    const entries = Object.entries(w.fits) as [ToneDimension, ToneValue][]
    if (entries.length === 0) return false
    return all ? entries.every(([d, v]) => tone[d] === v) : entries.some(([d, v]) => tone[d] === v)
  }
  let pool = data.toneWords.filter((w) => fits(w, true))
  if (pool.length === 0) pool = data.toneWords.filter((w) => fits(w, false))
  if (pool.length === 0) pool = data.toneWords

  const count = Math.min(rng.chance(0.5) ? 2 : 1, pool.length)
  const toneWords: string[] = []
  const remaining = [...pool]
  for (let i = 0; i < count; i++) {
    toneWords.push(remaining.splice(rng.int(remaining.length), 1)[0].word)
  }

  return { archetype: { id: a.id, label: a.label, drive: a.drive }, tone, toneWords }
}

function genClient(rng: Rng, data: Data, personality: Personality): Client {
  const sector = rng.pick(data.sectors)
  const niche = rng.pick(sector.niches)
  const scale = rng.pick(data.scales)
  const audience = `${rng.pick(data.audiences.who)}, ${rng.pick(data.audiences.context)}`
  const name = genName(rng, data, personality.archetype.id)
  return { sector: { id: sector.id, label: sector.label }, niche, scale, audience, name }
}

/** Fill `{token}` placeholders from a parts table, one pick per token. */
function fillTemplate(template: string, rng: Rng, parts: Record<string, string[]>): string {
  return template.replace(/\{(\w+)\}/g, (_, token: string) => {
    const list = parts[token]
    if (!list || list.length === 0) throw new Error(`No name parts for token {${token}}`)
    return rng.pick(list)
  })
}

function genName(rng: Rng, data: Data, archetypeId: string): string {
  const archetype = data.archetypes.find((a) => a.id === archetypeId)
  const patternWeights = data.names.patterns.map(
    (p) => (p.weight ?? 1) * (archetype?.namePatternWeights?.[p.id] ?? 1),
  )
  const blocked = new Set(data.names.blocklist.map((b) => b.toLowerCase()))
  let name = ''
  // Retry a few times on the same stream if a name collides with a real brand.
  for (let attempt = 0; attempt < 10; attempt++) {
    const pattern = rng.weighted(data.names.patterns, patternWeights)
    name = fillTemplate(pattern.template, rng, data.names.parts)
    if (!blocked.has(name.toLowerCase())) return name
  }
  throw new Error(`Could not generate a name that avoids the blocklist (last: ${name})`)
}

/** Opposing dimensions needed to call a tone a clash. One is normal variation (~70% of spins); two is a real fight. */
export const CLASH_THRESHOLD = 2

/** True when the tone pulls the opposite way from the sector's usual tone on at least two dimensions. */
export function isToneClash(tone: Tone, usual: Tone): boolean {
  return TONE_DIMENSIONS.filter((d) => tone[d] * usual[d] === -1).length >= CLASH_THRESHOLD
}

function genVoice(
  rng: Rng,
  data: Data,
  personality: Personality,
  client: Client,
  goalLabel: string,
): Voice {
  const sector = data.sectors.find((s) => s.id === client.sector.id)
  if (!sector) throw new Error(`Unknown sector "${client.sector.id}"`)
  const tone = personality.tone

  // Lead with one non-neutral dimension, chosen at random; all-neutral tones use neutral lines.
  const active = TONE_DIMENSIONS.filter((d) => tone[d] !== 0)
  let templates = data.sampleLines.neutral
  if (active.length > 0) {
    const dim = active[rng.int(active.length)]
    templates = data.sampleLines[dim][String(tone[dim]) as '-1' | '1']
  }
  const sampleLine = rng
    .pick(templates)
    .replaceAll('{name}', client.name)
    .replaceAll('{niche}', client.niche)
    .replaceAll('{goal}', goalLabel.toLowerCase())

  return { usualTone: sector.usualTone, toneClash: isToneClash(tone, sector.usualTone), sampleLine }
}
