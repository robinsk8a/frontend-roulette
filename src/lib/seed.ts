/** Seed helpers: default seed, new random seed, and the `?seed=` URL parameter. */

const SEED_PARAM = 'seed'

/** Today's date as YYYY-MM-DD in local time. */
export function todaySeed(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * A new random seed for "Spin". This is the one place that needs real
 * randomness, so it uses the Web Crypto API (never Math.random).
 */
export function randomSeed(): string {
  const bytes = new Uint8Array(5)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 8)
}

/** Seed from a URL query string (e.g. `location.search`), or today's date if absent or blank. */
export function seedFromSearch(search: string, now: Date = new Date()): string {
  const value = new URLSearchParams(search).get(SEED_PARAM)?.trim()
  return value ? value : todaySeed(now)
}

/** Same query string with the seed replaced (other params, such as locks, are kept). */
export function withSeed(search: string, seed: string): string {
  const params = new URLSearchParams(search)
  params.set(SEED_PARAM, seed)
  return `?${params.toString()}`
}

/** Query string that reproduces a seed. */
export function searchForSeed(seed: string): string {
  const params = new URLSearchParams()
  params.set(SEED_PARAM, seed)
  return `?${params.toString()}`
}
