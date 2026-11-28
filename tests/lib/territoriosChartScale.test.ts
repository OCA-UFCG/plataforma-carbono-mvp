import { describe, expect, it } from 'vitest'
import { isPlainKey, moveSelection, niceTicks, pickedYear, tickDecimals } from '@/lib/territorios/chartScale'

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

describe('tickDecimals', () => {
  it('gives the ticks the decimals their step needs, the same for all of them', () => {
    expect(tickDecimals([0, 0.3, 0.6, 0.9, 1.2, 1.5])).toBe(1) // Paraíba's fire axis: "0,0%" to "1,5%"
    expect(tickDecimals([0, 0.2, 0.4, 0.6])).toBe(1) // Campina Grande's
    expect(tickDecimals([0, 0.25, 0.5, 0.75, 1, 1.25])).toBe(2)
    expect(tickDecimals([0, 250, 500, 750])).toBe(0)
    expect(tickDecimals([0, 0.0005, 0.001])).toBe(3)
  })
})

// The year a chart shows is the one picked on it while the territory is the
// one it was picked on and the chart still draws it, or the chart's default
// (Review Focus 5: a year from the previous territory never shows).
describe('pickedYear', () => {
  const years = [2001, 2002, 2003]

  it('keeps the year picked on this territory while the chart draws it', () => {
    expect(pickedYear({ key: 'estados|paraiba', year: 2002 }, 'estados|paraiba', years, 2003)).toBe(2002)
  })

  it('falls back to the default with nothing picked, on another territory, or for a year not drawn', () => {
    expect(pickedYear(null, 'estados|paraiba', years, 2003)).toBe(2003)
    expect(pickedYear({ key: 'municipios|campina-grande', year: 2002 }, 'estados|paraiba', years, 2003)).toBe(2003)
    expect(pickedYear({ key: 'estados|paraiba', year: 1999 }, 'estados|paraiba', years, 2003)).toBe(2003)
  })
})
