import { describe, expect, it } from 'vitest'
import {
  COMPARATOR_MAX,
  COMPARATOR_MIN,
  COMPARATOR_START,
  COMPARATOR_YEARS,
  comparatorKey,
  comparatorShares,
  comparatorValueText,
  comparatorYearsFor,
  pickComparatorYear,
  pointerPosition,
} from '@/lib/territorios/comparator'

// The land use year comparator's divider (spec, "Land use year comparator";
// Figma 19591:17345, "Comparador de anos (swipe)").

describe('COMPARATOR_YEARS', () => {
  it('opens on the first year of MapBiomas against the last', () => {
    expect(COMPARATOR_YEARS).toEqual({ left: 1985, right: 2025 })
  })
})

// Review Focus 5: the years picked on one territory never show on another.
describe('comparatorYearsFor', () => {
  const pick = { key: 'estados|paraiba', left: 1990, right: 2010 }

  it('gives the years picked on the territory shown', () => {
    expect(comparatorYearsFor(pick, 'estados|paraiba')).toEqual({ left: 1990, right: 2010 })
  })

  it('gives 1985 | 2025 for a pick made on another territory, on none, or without a pick', () => {
    expect(comparatorYearsFor(pick, 'municipios|campina-grande')).toEqual({ left: 1985, right: 2025 })
    expect(comparatorYearsFor(pick, null)).toEqual({ left: 1985, right: 2025 })
    expect(comparatorYearsFor(null, 'estados|paraiba')).toEqual({ left: 1985, right: 2025 })
  })
})

describe('pickComparatorYear', () => {
  it('changes one side and keeps the other one picked on the same territory', () => {
    expect(pickComparatorYear({ key: 'estados|paraiba', left: 1990, right: 2010 }, 'estados|paraiba', 'right', 2000))
      .toEqual({ key: 'estados|paraiba', left: 1990, right: 2000 })
  })

  it('starts from 1985 | 2025 when the earlier pick was made on another territory', () => {
    expect(pickComparatorYear({ key: 'estados|paraiba', left: 1990, right: 2010 }, 'municipios|campina-grande', 'left', 2000))
      .toEqual({ key: 'municipios|campina-grande', left: 2000, right: 2025 })
    expect(pickComparatorYear(null, 'estados|paraiba', 'right', 2000)).toEqual({ key: 'estados|paraiba', left: 1985, right: 2000 })
  })
})

describe('comparatorKey', () => {
  it('moves 5 points with the arrows, 1 with Shift', () => {
    expect(comparatorKey('ArrowRight', false, 50)).toBe(55)
    expect(comparatorKey('ArrowLeft', false, 50)).toBe(45)
    expect(comparatorKey('ArrowRight', true, 50)).toBe(51)
    expect(comparatorKey('ArrowLeft', true, 50)).toBe(49)
  })

  it('moves 20 points with PageUp and PageDown', () => {
    expect(comparatorKey('PageUp', false, 50)).toBe(70)
    expect(comparatorKey('PageDown', false, 50)).toBe(30)
  })

  it('goes to 2 with Home and to 98 with End', () => {
    expect(comparatorKey('Home', false, 50)).toBe(2)
    expect(comparatorKey('End', false, 50)).toBe(98)
  })

  it('keeps the divider between 2 and 98', () => {
    expect(comparatorKey('PageDown', false, 10)).toBe(2)
    expect(comparatorKey('ArrowLeft', false, 3)).toBe(2)
    expect(comparatorKey('PageUp', false, 90)).toBe(98)
    expect(comparatorKey('ArrowRight', true, 98)).toBe(98)
    expect([COMPARATOR_MIN, COMPARATOR_MAX, COMPARATOR_START]).toEqual([2, 98, 50])
  })

  it('leaves every other key alone', () => {
    expect(comparatorKey('x', false, 50)).toBeNull()
    expect(comparatorKey('ArrowUp', false, 50)).toBeNull()
    expect(comparatorKey('Tab', false, 50)).toBeNull()
    expect(comparatorKey('Enter', true, 50)).toBeNull()
  })
})

describe('comparatorValueText', () => {
  it('names both years and where the divider stands', () => {
    expect(comparatorValueText(1985, 2025, 50)).toBe('1985 à esquerda e 2025 à direita; divisor em 50%')
  })

  it('reads a dragged position as a whole percent', () => {
    expect(comparatorValueText(1990, 2010, 37.6)).toBe('1990 à esquerda e 2010 à direita; divisor em 38%')
  })
})

describe('pointerPosition', () => {
  it('places the divider where the pointer is across the panel, kept between 2 and 98', () => {
    const panel = { left: 100, width: 400 }
    expect(pointerPosition(300, panel)).toBe(50)
    expect(pointerPosition(150, panel)).toBe(12.5)
    expect(pointerPosition(90, panel)).toBe(2)
    expect(pointerPosition(520, panel)).toBe(98)
  })

  it('keeps its place on a panel that measures nothing', () => {
    expect(pointerPosition(300, { left: 0, width: 0 })).toBeNull()
  })
})

describe('comparatorShares', () => {
  it('gives each year of the series its share, and null where it has none', () => {
    expect(comparatorShares([{ year: 1985, sharePct: 69.2 }, { year: 1986, sharePct: null }])).toEqual({ 1985: 69.2, 1986: null })
  })

  it('gives nothing while the series is missing', () => {
    expect(comparatorShares(null)).toEqual({})
    expect(comparatorShares(undefined)).toEqual({})
  })
})
