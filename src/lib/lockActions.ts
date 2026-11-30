import type { Brief, Dimension, Locks } from '../generator/types'

/** Dimensions in the order they appear in the lock controls. */
export const LOCK_LABELS: Record<Dimension, string> = {
  twist: 'Twist',
  timeBox: 'Time box',
  goal: 'Site goal',
  personality: 'Personality and tone',
  client: 'Client',
  palette: 'Palette',
  type: 'Typography',
  shape: 'Shape',
  layout: 'Page layout',
}

/** The value to pin for a dimension. A layout pins only its recipe, which keeps URLs short. */
function pinned<D extends Dimension>(brief: Brief, dim: D): Locks[D] {
  if (dim === 'layout') return { recipe: brief.layout.recipe } as Locks[D]
  return brief[dim] as Locks[D]
}

/** Locks after flipping one dimension: unlocked becomes locked at its current value, and back. */
export function toggleLock(brief: Brief, locks: Locks, dim: Dimension): Locks {
  const next: Locks = { ...locks }
  if (locks[dim] !== undefined) delete next[dim]
  else Object.assign(next, { [dim]: pinned(brief, dim) })
  return next
}
