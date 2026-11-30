import { DIMENSIONS, type Dimension, type Locks } from '../generator/types'

/**
 * Locks travel in the URL as `?lock=<base64url(JSON)>`. A lock holds the
 * resolved value of a dimension, so it survives changes to anything upstream.
 * Anything malformed is dropped silently: a bad link must never crash the app.
 */
const LOCK_PARAM = 'lock'

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

function fromBase64Url(encoded: string): string {
  const base64 = encoded.replaceAll('-', '+').replaceAll('_', '/')
  const binary = atob(base64)
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)))
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const isString = (v: unknown): v is string => typeof v === 'string'
const isLabeled = (v: unknown): boolean => isObject(v) && isString(v.id) && isString(v.label)
const isTone = (v: unknown): boolean =>
  isObject(v) &&
  ['funnySerious', 'formalCasual', 'respectfulIrreverent', 'enthusiasticMatterOfFact'].every(
    (k) => v[k] === -1 || v[k] === 0 || v[k] === 1,
  )

const isRecipe = (v: unknown): boolean =>
  isObject(v) && isString(v.seed) && isLabeled(v.goal) && isLabeled(v.timeBox) && isObject(v.overrides)

/** Shallow shape checks per dimension (enough to keep the generator and views safe). */
const validators: Record<Dimension, (v: unknown) => boolean> = {
  twist: (v) => isLabeled(v) && isObject(v) && isString(v.tip) && isObject(v.overrides),
  timeBox: (v) =>
    isLabeled(v) && isObject(v) && typeof v.minutes === 'number' && typeof v.maxSections === 'number',
  goal: isLabeled,
  personality: (v) =>
    isObject(v) &&
    isLabeled(v.archetype) &&
    isTone(v.tone) &&
    Array.isArray(v.toneWords) &&
    v.toneWords.every(isString),
  client: (v) =>
    isObject(v) &&
    isLabeled(v.sector) &&
    isString(v.niche) &&
    isString(v.scale) &&
    isString(v.audience) &&
    isString(v.name),
  palette: (v) =>
    isObject(v) &&
    typeof v.baseHue === 'number' &&
    Array.isArray(v.roles) &&
    v.roles.every((r) => isObject(r) && isString(r.role) && isString(r.hex) && isString(r.css) && isObject(r.oklch)) &&
    Array.isArray(v.contrast),
  type: (v) =>
    isObject(v) &&
    isString(v.strategy) &&
    isString(v.headingFamily) &&
    isString(v.bodyFamily) &&
    typeof v.scaleRatio === 'number' &&
    typeof v.headingWeight === 'number' &&
    Array.isArray(v.load),
  shape: (v) => isObject(v) && isString(v.radius) && isString(v.border) && isString(v.depth),
  layout: (v) =>
    isObject(v) &&
    (isRecipe(v.recipe) ||
      (isObject(v.archetype) &&
        isObject(v.grid) &&
        Array.isArray(v.sections) &&
        v.sections.every((s) => isObject(s) && Array.isArray(s.regions) && isObject(s.rect)) &&
        typeof v.height === 'number')),
}

export function encodeLocks(locks: Locks): string {
  return toBase64Url(JSON.stringify(locks))
}

export function decodeLocks(encoded: string): Locks {
  try {
    const parsed: unknown = JSON.parse(fromBase64Url(encoded))
    if (!isObject(parsed)) return {}
    const locks: Record<string, unknown> = {}
    for (const dim of DIMENSIONS) {
      if (dim in parsed && validators[dim](parsed[dim])) locks[dim] = parsed[dim]
    }
    return locks as Locks
  } catch {
    return {}
  }
}

export function locksFromSearch(search: string): Locks {
  const value = new URLSearchParams(search).get(LOCK_PARAM)
  return value ? decodeLocks(value) : {}
}

/** Add or remove the lock param on an existing set of URL params. */
export function setLocksParam(params: URLSearchParams, locks: Locks): void {
  if (Object.keys(locks).length === 0) params.delete(LOCK_PARAM)
  else params.set(LOCK_PARAM, encodeLocks(locks))
}
