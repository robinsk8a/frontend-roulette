import type { Rng } from '../lib/prng'
import type {
  BorderWeight,
  Data,
  Depth,
  IconStyle,
  Imagery,
  Motif,
  Personality,
  Radius,
  ResolvedOverrides,
  ShapeChoice,
  Texture,
} from './types'

/**
 * Shape and visual language (F2): independent primitives, nudged by the
 * archetype (round vs angular, per the research) but never forced, so
 * contradicting combinations still appear. A "named visual style" twist
 * replaces the primitives with its preset.
 */

const RADII: readonly Radius[] = ['sharp', 'subtle', 'round', 'pill', 'mixed']
const BORDERS: readonly BorderWeight[] = ['none', 'hairline', 'regular', 'thick']
const DEPTHS: readonly Depth[] = ['flat', 'soft', 'hard-offset', 'layered']
const MOTIFS: readonly Motif[] = ['geometric', 'organic', 'lines', 'dots', 'none']
const IMAGERY: readonly Imagery[] = ['photography', 'illustration', '3d-render', 'abstract', 'type-only']
const ICONS: readonly IconStyle[] = ['outline', 'filled', 'duotone', 'hand-drawn', 'none']
const TEXTURES: readonly Texture[] = ['none', 'grain', 'paper', 'mesh']

const RADIUS_BASE = [1, 1.5, 1.5, 0.7, 1]
const RADIUS_BY_ROUNDNESS: Record<-1 | 0 | 1, number[]> = {
  [-1]: [2.5, 2, 0.6, 0.1, 1],
  0: [1, 1, 1, 1, 1],
  1: [0.3, 1, 2.5, 1.5, 1],
}
const MOTIF_BY_ROUNDNESS: Record<-1 | 0 | 1, number[]> = {
  [-1]: [2, 0.5, 1.5, 1, 1],
  0: [1, 1, 1, 1, 1],
  1: [0.5, 2, 0.7, 1, 1],
}
const DEPTH_BY_ROUNDNESS: Record<-1 | 0 | 1, number[]> = {
  [-1]: [1, 0.5, 1.6, 0.8, 1],
  0: [1, 1, 1, 1, 1],
  1: [1, 1.6, 0.4, 1, 1],
}

const times = (a: number[], b: number[]) => a.map((x, i) => x * b[i])

export function genShape(rng: Rng, data: Data, personality: Personality, overrides: ResolvedOverrides): ShapeChoice {
  const round = data.archetypes.find((a) => a.id === personality.archetype.id)?.roundness ?? 0

  // Fixed draw order so overrides never shift other choices.
  const radius = rng.weighted(RADII, times(RADIUS_BASE, RADIUS_BY_ROUNDNESS[round]))
  const border = rng.weighted(BORDERS, [1, 1.5, 1.5, 0.8])
  const depth = rng.weighted(DEPTHS, times([2, 1.5, 0.7, 0.7], DEPTH_BY_ROUNDNESS[round].slice(0, 4)))
  const motif = rng.weighted(MOTIFS, times([1, 1, 1, 1, 1.2], MOTIF_BY_ROUNDNESS[round]))
  const imagery = rng.weighted(IMAGERY, [3, 2, 1, 1.5, 1])
  const icons = rng.weighted(ICONS, [3, 2, 1, 1, 1])
  const texture = rng.weighted(TEXTURES, [4, 1, 1, 0.7])

  let shape: ShapeChoice = { radius, border, depth, motif, imagery, icons, texture }

  const styleId = overrides['shape.namedStyle']
  const style = styleId ? data.namedStyles.find((s) => s.id === styleId) : undefined
  if (style) {
    shape = {
      ...shape,
      ...style.primitives,
      namedStyle: { id: style.id, name: style.name, traits: style.traits },
    }
  }
  if (overrides['shape.radius']) shape.radius = overrides['shape.radius']
  if (overrides['shape.imagery']) shape.imagery = overrides['shape.imagery']
  return shape
}
