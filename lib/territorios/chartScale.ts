// The scale and the keys of the report's year-by-year charts (spec, "Charts"):
// the ticks of the value axis, how the arrows move the selected year, and
// which year a chart shows once the visitor picked one. Pure, so the rules
// are under a unit test (tests/lib/territoriosChartScale.test.ts).

/** Steps of an axis, times a power of ten. */
const STEPS = [1, 2, 2.5, 3, 5, 10]

/** At most this many ticks, 0 included: five steps. */
const MAX_TICKS = 6

/** Drops the float noise of a multiplication: 3 × 0.3 is 0.9, not 0.8999999999999999. */
const clean = (n: number) => Number(n.toPrecision(12))

/**
 * The ticks of a value axis from 0: the smallest step of 1, 2, 2,5, 3 or 5 ×
 * 10ⁿ that reaches `max` in at most six ticks, the last at or past `max`.
 * The next step is never more than twice the one before, so there are always
 * four to six ticks. [0, 1] when there is nothing to draw.
 */
export function niceTicks(max: number): number[] {
  if (!(max > 0) || !Number.isFinite(max)) return [0, 1]
  const target = max / (MAX_TICKS - 1)
  const power = 10 ** Math.floor(Math.log10(target))
  const step = clean(STEPS.find((s) => s * power >= target * (1 - 1e-9))! * power)
  const count = Math.ceil(max / step - 1e-9)
  return Array.from({ length: count + 1 }, (_, i) => clean(i * step))
}

/**
 * The decimals the ticks need to print exactly, the same for all of them and
 * at most 3: 1 for an axis by 0,3 ("0,0%" to "1,5%"), 0 for whole steps.
 */
export function tickDecimals(ticks: number[]): number {
  let digits = 0
  for (const tick of ticks) {
    while (digits < 3 && Math.abs(clean(tick * 10 ** digits) - Math.round(tick * 10 ** digits)) > 1e-9) digits++
  }
  return digits
}

/** A year picked on a chart, with the territory it was picked on. */
export interface PickedYear {
  key:  string
  year: number
}

/**
 * The year a chart shows: the one picked on it while the territory is the
 * one it was picked on and the chart draws that year, else the chart's
 * default. A year picked on one territory never shows on the next.
 */
export function pickedYear(picked: PickedYear | null, territoryKey: string, years: readonly number[], fallback: number): number {
  return picked && picked.key === territoryKey && years.includes(picked.year) ? picked.year : fallback
}

/**
 * A key the chart may take: none of Alt, Ctrl or ⌘ held, so the browser's own
 * shortcuts (Alt+← goes back) still reach the browser.
 */
export function isPlainKey(event: { altKey: boolean; ctrlKey: boolean; metaKey: boolean }): boolean {
  return !event.altKey && !event.ctrlKey && !event.metaKey
}

/**
 * The bar a key moves the selection to: ← and → one year, kept between the
 * ends; Home the first, End the last. Null for any other key, which the page
 * keeps.
 */
export function moveSelection(key: string, index: number, count: number): number | null {
  const last = count - 1
  switch (key) {
    case 'ArrowLeft':  return Math.max(0, index - 1)
    case 'ArrowRight': return Math.min(last, index + 1)
    case 'Home':       return 0
    case 'End':        return last
    default:           return null
  }
}
