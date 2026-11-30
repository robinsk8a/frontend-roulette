import { describe, expect, it } from 'vitest'
import { data } from '../data'
import { generate } from '../generator/generate'
import { DIMENSIONS, type Dimension, type Locks } from '../generator/types'
import { decodeLocks, encodeLocks } from './locks'
import { toggleLock } from './lockActions'

/** What the app does: lock in the brief, round-trip through the URL, then spin. */
const lockThrough = (locks: Locks, dims: Dimension[], from = generate('origin', data, locks)) => {
  let next = locks
  for (const d of dims) next = toggleLock(from, next, d)
  return decodeLocks(encodeLocks(next))
}

describe('lock toggling', () => {
  it('locks at the current value and unlocks again', () => {
    const b = generate('t', data)
    const locked = toggleLock(b, {}, 'palette')
    expect(locked.palette).toEqual(b.palette)
    expect(toggleLock(b, locked, 'palette')).toEqual({})
  })

  it('does not mutate the previous locks', () => {
    const b = generate('t', data)
    const before: Locks = {}
    toggleLock(b, before, 'goal')
    expect(before).toEqual({})
  })
})

describe('F6: locked dimensions stay identical across re-rolls', () => {
  it('every dimension survives a spin, through the URL encoding', () => {
    const origin = generate('origin', data)
    for (const dim of DIMENSIONS) {
      const locks = lockThrough({}, [dim], origin)
      for (let i = 0; i < 40; i++) {
        const spun = generate(`spin-${i}`, data, locks)
        expect(spun.locked).toEqual([dim])
        expect(spun[dim], `${dim} #${i}`).toEqual(origin[dim])
      }
    }
  })

  it('unlocked dimensions do change, and all locked ones at once still hold', () => {
    const origin = generate('origin', data)
    const locks = lockThrough({}, ['palette', 'layout', 'client'], origin)
    const spun = generate('other', data, locks)
    expect(spun.palette).toEqual(origin.palette)
    expect(spun.layout).toEqual(origin.layout)
    expect(spun.client).toEqual(origin.client)
    expect(spun.type).not.toEqual(origin.type)
    expect(spun.goal.id === origin.goal.id && spun.twist.id === origin.twist.id).toBe(false)
  })

  it('a locked layout keeps its time box even when the time box is re-rolled', () => {
    const origin = generate('origin', data)
    const locks = lockThrough({}, ['layout'], origin)
    for (let i = 0; i < 20; i++) {
      const spun = generate(`s${i}`, data, locks)
      expect(spun.layout.timeBox).toEqual(origin.timeBox)
      expect(spun.layout.sections.map((s) => s.stretch)).toEqual(origin.layout.sections.map((s) => s.stretch))
    }
  })

  it('layout locks are small in the URL', () => {
    const origin = generate('origin', data)
    const encoded = encodeLocks(lockThrough({}, ['layout'], origin))
    expect(encoded.length).toBeLessThan(700)
  })

  it('the full set of locks stays a reasonable URL length', () => {
    const origin = generate('origin', data)
    const all = lockThrough({}, [...DIMENSIONS], origin)
    expect(encodeLocks(all).length).toBeLessThan(6000)
  })

  it('a layout lock regenerates the same layout as the original, for many seeds', () => {
    for (let i = 0; i < 200; i++) {
      const origin = generate(`o${i}`, data)
      const locks = lockThrough({}, ['layout'], origin)
      expect(generate('anything', data, locks).layout).toEqual(origin.layout)
    }
  })
})
