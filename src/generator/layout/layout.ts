import type { Rng } from '../../lib/prng'
import type {
  Density,
  Labeled,
  Layout,
  LayoutData,
  LayoutSection,
  PageArchetypeDef,
  Region,
  ResolvedOverrides,
  TimeBox,
} from '../types'
import { CANVAS_WIDTH, genGridSpec, gridLabel, makeGeo } from './grid'
import { BUILDERS, RESERVED_VARIANTS, type Built, type Ctx } from './sections'

/**
 * The procedural wireframe (F5). Plain data in, plain data out:
 * page = archetype + grid + ordered sections (+ break operators applied),
 * section = type + variant + regions, region = rect + slot role.
 * Rendering is a separate step (see components/WireframeView).
 */

/** Sections that never carry a heading and do not count against the time box. */
const CHROME = new Set(['nav', 'footer'])
/** Sections worth repeating with a different variant. */
const REPEATABLE = ['features', 'gallery', 'alternating', 'content', 'testimonials', 'cta', 'blog', 'stats']
/** What can replace a dropped hero. */
const HERO_REPLACEMENTS = ['gallery', 'content', 'bento']
const OPERATOR_ORDER = ['drop-hero', 'reorder', 'repeat', 'invert-density'] as const

interface Item {
  type: string
  variant?: string
  added?: boolean
}

export interface LayoutInput {
  goal: Labeled
  timeBox: TimeBox
  overrides: ResolvedOverrides
}

export function genLayout(rng: Rng, data: LayoutData, input: LayoutInput): Omit<Layout, 'recipe'> {
  const { goal, timeBox, overrides } = input
  const sectionDef = (id: string) => {
    const def = data.sections.find((s) => s.id === id)
    if (!def) throw new Error(`Unknown section type "${id}"`)
    return def
  }

  // --- page archetype, weighted by the goal (weights, not hard rules)
  const forced = overrides['layout.archetype']
  const archetype: PageArchetypeDef =
    (forced ? data.pageArchetypes.find((a) => a.id === forced) : undefined) ??
    rng.weighted(
      data.pageArchetypes,
      data.pageArchetypes.map((a) => a.goalWeights[goal.id] ?? a.base ?? 1),
    )

  // --- grid
  const gridSpec = genGridSpec(rng, data, overrides)
  const g = makeGeo(gridSpec)

  // --- fixed draws, so a missing operator never shifts later choices
  const operatorRolls = OPERATOR_ORDER.map((name) => rng.chance(data.operators[name] ?? 0))
  const extrasCount = rng.int(3)
  const densityRoll = rng.chance(0.5)

  const singleScreen = archetype.id === 'single-screen'
  let items: Item[] = archetype.sections.map(([type, variant]) => ({
    type,
    variant: Array.isArray(variant) ? variant[rng.int(variant.length)] : variant,
  }))

  // --- goal extras: sections this goal makes more likely
  if (!singleScreen) {
    const pool = (data.goalExtras[goal.id] ?? []).filter((t) => !items.some((i) => i.type === t))
    const picked: string[] = []
    for (let i = 0; i < Math.min(extrasCount, pool.length); i++) {
      const rest = pool.filter((t) => !picked.includes(t))
      picked.push(rest[rng.int(rest.length)])
    }
    const footerAt = items.findIndex((i) => i.type === 'footer')
    items.splice(footerAt < 0 ? items.length : footerAt, 0, ...picked.map((type) => ({ type })))
  }

  // --- break operators
  const applied: string[] = []
  let density: Density = 'normal'
  const [dropHero, reorder, repeat, invert] = operatorRolls
  if (!singleScreen) {
    if (dropHero) {
      const at = items.findIndex((i) => i.type === 'hero')
      if (at >= 0) {
        items[at] = { type: HERO_REPLACEMENTS[rng.int(HERO_REPLACEMENTS.length)] }
        applied.push('drop-hero')
      }
    }
    if (reorder) {
      // Move a late content section to just after the lead section.
      const lead = firstContentIndex(items)
      const candidates = items.map((_, i) => i).filter((i) => i > lead + 2 && !CHROME.has(items[i].type))
      if (candidates.length > 0) {
        const from = candidates[rng.int(candidates.length)]
        const [moved] = items.splice(from, 1)
        items.splice(lead + 1, 0, moved)
        applied.push('reorder')
      }
    }
    if (repeat) {
      const candidates = items.map((_, i) => i).filter((i) => REPEATABLE.includes(items[i].type))
      if (candidates.length > 0) {
        const at = candidates[rng.int(candidates.length)]
        items.splice(at + 1, 0, { type: items[at].type, variant: '__other__' })
        applied.push('repeat')
      }
    }
    if (invert) {
      density = densityRoll ? 'sparse' : 'dense'
      applied.push('invert-density')
    }
  }

  // --- resolve variants (repeats pick a different variant from the original)
  items = items.map((item, i) => {
    const def = sectionDef(item.type)
    const reserved = RESERVED_VARIANTS[item.type] ?? []
    if (item.variant && item.variant !== '__other__') return item
    const previous = item.variant === '__other__' ? items[i - 1].variant : undefined
    const options = def.variants.filter((v) => !reserved.includes(v) && v !== previous)
    return { ...item, variant: options[rng.int(options.length)] }
  })
  // Fix repeats whose "previous" variant was itself resolved afterwards.
  for (let i = 1; i < items.length; i++) {
    if (items[i].type === items[i - 1].type && items[i].variant === items[i - 1].variant && !items[i].added) {
      const def = sectionDef(items[i].type)
      const reserved = RESERVED_VARIANTS[items[i].type] ?? []
      const options = def.variants.filter((v) => !reserved.includes(v) && v !== items[i - 1].variant)
      if (options.length > 0) items[i] = { ...items[i], variant: options[rng.int(options.length)] }
    }
  }

  // --- the CTA rule: sell, leads, sign up and register need a reachable CTA in the core page
  const needsCta = data.ctaGoals.includes(goal.id)
  const leadIndex = () => items.findIndex((i) => sectionDef(i.type).heading)

  const build = (list: Item[]): LayoutSection[] => {
    const lead = list.findIndex((i) => sectionDef(i.type).heading)
    let contentIndex = -1
    return list.map((item, i) => {
      const def = sectionDef(item.type)
      const variant = item.variant ?? def.variants[0]
      const builder = BUILDERS[item.type]?.[variant]
      if (!builder) throw new Error(`No builder for ${item.type}/${variant}`)
      const ctx: Ctx = { g, rng, density, axis: gridSpec.axis, tall: !!archetype.tall, lead: i === lead }
      const built: Built = builder(ctx)
      const isChrome = CHROME.has(item.type)
      if (!isChrome) contentIndex++
      const minHeight = archetype.tall && !isChrome ? 810 : 0
      return {
        type: item.type,
        name: def.label,
        variant,
        rect: { x: 0, y: 0, w: CANVAS_WIDTH, h: Math.max(built.height, minHeight) },
        regions: built.regions,
        stretch: !isChrome && contentIndex >= timeBox.maxSections,
        ...(item.added ? { added: true } : {}),
      }
    })
  }

  let sections = build(items)
  if (needsCta && !singleScreen && !sections.some((s) => !s.stretch && s.regions.some((r) => r.role === 'cta'))) {
    items.splice(leadIndex() + 1, 0, { type: 'cta', variant: 'centered', added: true })
    sections = build(items)
  }

  // --- stack the sections into page coordinates and number the headings
  let y = 0
  let h1Placed = false
  for (const s of sections) {
    s.rect.y = y
    for (const r of s.regions) {
      r.rect.y += y
      if (r.role === 'heading') {
        r.level = h1Placed ? 2 : 1
        h1Placed = true
      }
    }
    y += s.rect.h
  }

  return {
    timeBox,
    archetype: { id: archetype.id, label: archetype.label },
    grid: gridSpec,
    gridLabel: gridLabel(gridSpec),
    density,
    breakOperators: applied,
    width: CANVAS_WIDTH,
    height: y,
    sections,
  }
}

function firstContentIndex(items: Item[]): number {
  return Math.max(0, items.findIndex((i) => !CHROME.has(i.type)))
}

export type { Region }
