'use client'

// The year the visitor picked on one of the report's year-by-year charts
// (rain, land use, fire), kept with the territory it was picked on: a year
// picked on one territory never shows on the next, which opens on the
// chart's default, nor does a year the chart no longer draws (Review Focus 5).
// The rule is pickedYear() in lib/territorios/chartScale.ts, under its test.

import { useState } from 'react'
import { pickedYear, type PickedYear } from '@/lib/territorios/chartScale'

export function usePickedYear(territoryKey: string, years: readonly number[], fallback: number) {
  const [picked, setPicked] = useState<PickedYear | null>(null)
  return {
    /** The picked year, or the default. */
    selected: pickedYear(picked, territoryKey, years, fallback),
    /** The chart's onSelect. */
    pick:     (year: number) => setPicked({ key: territoryKey, year }),
    /** The chart's onLeave: back to the default. */
    reset:    () => setPicked(null),
  }
}
