import { describe, expect, it } from 'vitest'
import { isPlainKey, moveSelection, niceTicks } from '@/lib/territorios/chartScale'

describe('niceTicks', () => {
  it('takes the smallest step of 1, 2, 2,5, 3 or 5 × 10ⁿ that covers the maximum in at most six ticks from 0', () => {
    expect(niceTicks(1082)).toEqual([0, 250, 500, 750, 1000, 1250]) // Campina Grande's rain axis
    expect(niceTicks(1618)).toEqual([0, 500, 1000, 1500, 2000]) // Paraíba's rain axis
    expect(niceTicks(1.32)).toEqual([0, 0.3, 0.6, 0.9, 1.2, 1.5]) // Paraíba's fire axis
  })

  it('ends on the maximum itself when it falls on a step', () => {
    expect(niceTicks(1000)).toEqual([0, 200, 400, 600, 800, 1000])
    expect(niceTicks(2.5)).toEqual([0, 0.5, 1, 1.5, 2, 2.5])
  })

  it('always draws four to six ticks', () => {
    for (const max of [0.07, 0.9, 1.6, 2.6, 3.1, 5.1, 47, 99, 101, 640, 1_999, 86_000]) {
      const ticks = niceTicks(max)
      expect(ticks[0], `${max}`).toBe(0)
      expect(ticks.length, `${max}`).toBeGreaterThanOrEqual(4)
      expect(ticks.length, `${max}`).toBeLessThanOrEqual(6)
      expect(ticks.at(-1)!, `${max}`).toBeGreaterThanOrEqual(max)
    }
  })

  it('gives an axis to a series with nothing to draw', () => {
    expect(niceTicks(0)).toEqual([0, 1])
    expect(niceTicks(Number.NaN)).toEqual([0, 1])
    expect(niceTicks(-5)).toEqual([0, 1])
  })
})

describe('moveSelection', () => {
  it('moves one year with the arrows, kept between the ends', () => {
    expect(moveSelection('ArrowRight', 12, 41)).toBe(13)
    expect(moveSelection('ArrowLeft', 12, 41)).toBe(11)
    expect(moveSelection('ArrowRight', 40, 41)).toBe(40)
    expect(moveSelection('ArrowLeft', 0, 41)).toBe(0)
  })

  it('goes to the first and the last year with Home and End', () => {
    expect(moveSelection('Home', 12, 41)).toBe(0)
    expect(moveSelection('End', 12, 41)).toBe(40)
  })

  it('leaves a key with Alt, Ctrl or ⌘ to the browser, as Alt+← goes back', () => {
    const none = { altKey: false, ctrlKey: false, metaKey: false }
    expect(isPlainKey(none)).toBe(true)
    expect(isPlainKey({ ...none, altKey: true })).toBe(false)
    expect(isPlainKey({ ...none, ctrlKey: true })).toBe(false)
    expect(isPlainKey({ ...none, metaKey: true })).toBe(false)
  })

  it('leaves every other key to the page', () => {
    expect(moveSelection('a', 12, 41)).toBeNull()
    expect(moveSelection('ArrowUp', 12, 41)).toBeNull()
    expect(moveSelection('Tab', 12, 41)).toBeNull()
    expect(moveSelection('Enter', 12, 41)).toBeNull()
  })
})
