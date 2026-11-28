// The land use year comparator on the story map (spec, "Land use year
// comparator"; Figma 19591:17345, "Comparador de anos (swipe)"): two years of
// the map side by side, split by a divider the visitor drags or moves with the
// keys. Its position is a percent of the panel's width from the left.

import { LAND_USE_FIRST_YEAR, LAND_USE_LAST_YEAR } from '@/config/territorios/story'
import { UI } from '@/config/territorios/storyScript'
import type { NativeShareYear } from '@/types/territorios'

/** The two years the map compares, left and right. */
export interface ComparatorYears {
  left:  number
  right: number
}

/** The years the visitor picked, with the territory they were picked on. */
export interface ComparatorPick extends ComparatorYears {
  key: string
}

export type ComparatorSide = keyof ComparatorYears

/** The two years the map compares until the visitor picks others: the first and the last. */
export const COMPARATOR_YEARS: Readonly<ComparatorYears> = { left: LAND_USE_FIRST_YEAR, right: LAND_USE_LAST_YEAR }

/**
 * The years the map compares on the territory `territoryKey`: the pick made
 * on it, or 1985 | 2025 for a pick made on another one, so a year picked on
 * one territory never shows on the next (TerritoriosApp drops such a pick).
 */
export function comparatorYearsFor(pick: ComparatorPick | null, territoryKey: string | null): ComparatorYears {
  return pick && pick.key === territoryKey ? { left: pick.left, right: pick.right } : COMPARATOR_YEARS
}

/** The pick after one side's select changed on `territoryKey`; the other side as shown there. */
export function pickComparatorYear(
  prev: ComparatorPick | null,
  territoryKey: string,
  side: ComparatorSide,
  year: number,
): ComparatorPick {
  return { ...comparatorYearsFor(prev, territoryKey), key: territoryKey, [side]: year }
}

/** Where the divider opens, comparing the first year with the last. */
export const COMPARATOR_START = 50
/** Home and End, and the ends the keys and the pointer stop at. */
export const COMPARATOR_MIN = 2
export const COMPARATOR_MAX = 98

const clamp = (value: number) => Math.min(Math.max(value, COMPARATOR_MIN), COMPARATOR_MAX)

/**
 * The divider's position after a key: ← → 5 points (1 with Shift), PageDown
 * PageUp 20, Home 2, End 98, kept between 2 and 98. Null for any other key,
 * which the divider leaves to the browser.
 */
export function comparatorKey(key: string, shift: boolean, value: number): number | null {
  const step = shift ? 1 : 5
  switch (key) {
    case 'ArrowLeft':  return clamp(value - step)
    case 'ArrowRight': return clamp(value + step)
    case 'PageDown':   return clamp(value - 20)
    case 'PageUp':     return clamp(value + 20)
    case 'Home':       return COMPARATOR_MIN
    case 'End':        return COMPARATOR_MAX
    default:           return null
  }
}

/** The divider's aria-valuetext: "1985 à esquerda e 2025 à direita; divisor em 50%". */
export function comparatorValueText(left: number, right: number, position: number): string {
  return UI.comparatorValue(left, right, Math.round(position))
}

/**
 * The divider's position under a pointer at `clientX` over the panel, kept
 * between 2 and 98; null while the panel measures nothing.
 */
export function pointerPosition(clientX: number, panel: { left: number; width: number }): number | null {
  if (!(panel.width > 0)) return null
  return clamp(((clientX - panel.left) / panel.width) * 100)
}

/** Each year's native vegetation for the comparator's pills; empty while the series is missing. */
export function comparatorShares(series: NativeShareYear[] | null | undefined): Record<number, number | null> {
  return Object.fromEntries((series ?? []).map((p) => [p.year, p.sharePct]))
}
