// The three classes of the territory's years, and where the year falls among
// them (Figma 19591:12116, "Como esse ano é classificado?"): dry, normal and
// rainy as three equal bands, each named over the bar with its limits in mm,
// and a pointer under the year's place with its rain. Inside a band the
// pointer follows the value, between the band's limits and the driest and
// rainiest years of the series at the two open ends.

import { RAIN_COLORS } from '@/config/territorios/palette'
import type { RainYearKind } from '@/types/territorios'
import { ChartFigure, cssVars } from './ChartFigure'
import '@/app/territorios-graficos.css'

export interface RainClassBarProps {
  /** The class limits: below `lowMm` dry, above `highMm` rainy. */
  lowMm:    number
  highMm:   number
  /** The driest and rainiest years of the series, the bar's two ends. */
  minMm:    number
  maxMm:    number
  bands:    Record<RainYearKind, { name: string; range: string }>
  /** The year's place and its words, "Paraíba: 606 mm"; null when the year has no data. */
  marker:   { valueMm: number; label: string } | null
  description: string
}

const KINDS: RainYearKind[] = ['seco', 'normal', 'chuvoso']
const THIRD = 100 / 3

const round2 = (n: number) => Math.round(n * 100) / 100

function within(value: number, from: number, to: number): number {
  if (!(to > from)) return 0.5
  return Math.min(Math.max((value - from) / (to - from), 0), 1)
}

/** Where the value sits on the bar, in percent. */
export function rainClassPct(valueMm: number, lowMm: number, highMm: number, minMm: number, maxMm: number): number {
  if (valueMm < lowMm) return round2(within(valueMm, Math.min(minMm, valueMm), lowMm) * THIRD)
  if (valueMm <= highMm) return round2(THIRD + within(valueMm, lowMm, highMm) * THIRD)
  return round2(2 * THIRD + within(valueMm, highMm, Math.max(maxMm, valueMm)) * THIRD)
}

export default function RainClassBar({
  lowMm, highMm, minMm, maxMm, bands, marker, description,
}: RainClassBarProps) {
  return (
    <ChartFigure description={description} className="tg-class">
      <div className="tg-class-bands">
        {KINDS.map((kind) => (
          <p key={kind} className={`tg-class-band tg-class-band--${kind}`}>
            <span className="tg-class-name">{bands[kind].name}</span>
            <span className="tg-num">{bands[kind].range}</span>
          </p>
        ))}
      </div>
      <div className="tg-class-track">
        {KINDS.map((kind) => <span key={kind} className="tg-class-segment" style={{ background: RAIN_COLORS[kind] }} />)}
      </div>
      <div className="tg-class-marker">
        {marker && (
          <span
            className="tg-class-at"
            style={cssVars({ '--at': `${rainClassPct(marker.valueMm, lowMm, highMm, minMm, maxMm)}%` })}
          >
            <span className="tg-class-pointer" />
            <span className="tg-class-label tg-num">{marker.label}</span>
          </span>
        )}
      </div>
    </ChartFigure>
  )
}
