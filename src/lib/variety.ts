import type { Brief } from '../generator/types'

/**
 * The measurable stand-in for "10 spins look clearly different side by side".
 * Perceptual variety comes from big choices (archetype, grid, hero), so those are what we count.
 *
 * Seeds are independent, so "no two neighbours share a hero" is unreachable (with ~7 hero
 * variants, 11 neighbour pairs make a clean run roughly 1 batch in 5). The check allows two
 * repeats and asks for enough distinct leads overall instead.
 */
export const MIN_DISTINCT_COMBOS = 6
export const MIN_DISTINCT_LEADS = 5
export const MAX_ADJACENT_SAME_LEAD = 2

export interface VarietyReport {
  count: number
  /** Distinct page archetype + grid type pairs. */
  combos: number
  /** Distinct page archetypes. */
  archetypes: number
  /** Pairs of neighbours (in the given order) whose heroes use the same variant. */
  adjacentSameHero: number
  /** Distinct lead-section variants (hero or its replacement). */
  leadVariants: number
  passes: boolean
}

const leadVariant = (b: Brief): string | undefined => {
  const lead = b.layout.sections.find((s) => s.type !== 'nav')
  return lead ? `${lead.type}/${lead.variant}` : undefined
}

export function varietyReport(briefs: readonly Brief[]): VarietyReport {
  const combos = new Set(briefs.map((b) => `${b.layout.archetype.id}|${b.layout.grid.type}`)).size
  const archetypes = new Set(briefs.map((b) => b.layout.archetype.id)).size
  const leads = briefs.map(leadVariant)
  let adjacentSameHero = 0
  for (let i = 1; i < leads.length; i++) if (leads[i] && leads[i] === leads[i - 1]) adjacentSameHero++
  const needed = Math.min(MIN_DISTINCT_COMBOS, briefs.length)
  return {
    count: briefs.length,
    combos,
    archetypes,
    adjacentSameHero,
    leadVariants: new Set(leads).size,
    passes:
      combos >= needed &&
      new Set(leads).size >= Math.min(MIN_DISTINCT_LEADS, briefs.length) &&
      adjacentSameHero <= MAX_ADJACENT_SAME_LEAD,
  }
}

/** The 12 seeds of a batch: `${prefix}-${batch}-${i}`. */
export function batchSeeds(prefix: string, batch: number, size = 12): string[] {
  return Array.from({ length: size }, (_, i) => `${prefix}-${batch}-${i + 1}`)
}
