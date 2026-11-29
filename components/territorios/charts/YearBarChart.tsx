'use client'

// One bar per year that the visitor can inspect (spec, "Charts"; Figma
// 19591:12116 and 19591:13013): hovering, focusing or clicking a bar selects
// its year, which the parent shows in its summary above the chart, and the
// selected bar is outlined with a pointer over it. Rain uses it, and fire will.
//
// The bars are what a screen reader reads: a group named by the chart's
// heading and described by its keys, and one image per year, "1985: 1.618 mm,
// chuvoso". The selection, the keys and the focus follow useYearSelection,
// shared with YearLineChart. The axes repeat the bars' words and are hidden
// from it. Without onSelect, on an A4 sheet, the chart is a picture of its
// selected year: nothing to hover, press or tab to.

import { useId } from 'react'
import { cssVars, outlineOf } from './ChartFigure'
import { useYearSelection } from './useYearSelection'
import '@/app/territorios-graficos.css'

export interface YearBar {
  year:      number
  /** Null for a year without data: its place stays, with nothing drawn. */
  value:     number | null
  color:     string
  /** "1985: 1.618 mm, chuvoso". */
  ariaLabel: string
}

export interface YearBarChartProps {
  bars:        YearBar[]
  /** The selected year. */
  selected:    number
  /** Hover, focus, click and the keys select a year; left out, the chart is static. */
  onSelect?:   (year: number) => void
  /** The mouse or the focus left the chart: the parent restores its default year. */
  onLeave?:    () => void
  /** The value axis from 0; the last tick tops the plot (niceTicks). */
  ticks:       number[]
  formatTick:  (n: number) => string
  /** The dashed line of the mean, in the bars' unit. */
  mean?:       number
  /** How to use the keys, the group's description. */
  instruction: string
  /** Id of the chart's heading, the group's name ("Como foi a chuva ano a ano?"). */
  labelledBy?: string
}

const round2 = (n: number) => Math.round(n * 100) / 100

const noop = () => {}

/** A value's height on the axis, in percent, kept on the plot. */
function heightPct(value: number, top: number): number {
  if (!Number.isFinite(value) || !(top > 0)) return 0
  return round2(Math.min(Math.max(value / top, 0), 1) * 100)
}

export default function YearBarChart({
  bars, selected, onSelect, onLeave, ticks, formatTick, mean, instruction, labelledBy,
}: YearBarChartProps) {
  const instructionId = useId()
  const top = ticks[ticks.length - 1] ?? 0
  const count = bars.length
  const interactive = onSelect !== undefined
  const { selectedAt, tabAt, itemRef, groupHandlers } = useYearSelection({
    years: bars.map((b) => b.year), selected, onSelect: onSelect ?? noop, onLeave: onLeave ?? noop,
  })

  return (
    <div className="tg-ybars">
      <div className="tg-ybars-axis" aria-hidden="true">
        {ticks.map((tick) => <span key={tick} style={{ bottom: `${heightPct(tick, top)}%` }}>{formatTick(tick)}</span>)}
      </div>
      <div className="tg-ybars-plot">
        {ticks.slice(1).map((tick) => (
          <span key={tick} className="tg-ybars-grid" style={{ bottom: `${heightPct(tick, top)}%` }} aria-hidden="true" />
        ))}
        {/* The spec's pattern (Charts): a group of role=img bars with a roving tabindex, the keys and the pointer moving the selection (useYearSelection). */}
        <div
          role="group"
          aria-labelledby={labelledBy}
          aria-describedby={interactive ? instructionId : undefined}
          className="tg-ybars-bars"
          {...(interactive ? groupHandlers : {})}
        >
          {bars.map((bar, i) => {
            const isSelected = i === selectedAt
            const classes = ['tg-ybar', isSelected && 'tg-ybar--selected', bar.value === null && 'tg-ybar--empty']
            return (
              <div
                key={bar.year}
                ref={itemRef(i)}
                className={classes.filter(Boolean).join(' ')}
                style={cssVars({ '--h': `${bar.value === null ? 0 : heightPct(bar.value, top)}%` })}
                role="img"
                aria-label={bar.ariaLabel}
                tabIndex={interactive ? (i === tabAt ? 0 : -1) : undefined}
                data-index={i}
              >
                {bar.value !== null && (
                  <span className="tg-ybar-fill" style={{ background: bar.color, boxShadow: outlineOf(bar.color) }} />
                )}
                {isSelected && <span className="tg-ybar-pointer" />}
              </div>
            )
          })}
        </div>
        {mean !== undefined && Number.isFinite(mean) && (
          <span className="tg-ybars-mean" style={{ bottom: `${heightPct(mean, top)}%` }} />
        )}
      </div>
      <div className="tg-ybars-years" aria-hidden="true">
        {bars.map((bar, i) => bar.year % 5 === 0 && (
          <span key={bar.year} style={{ left: `${round2(((i + 0.5) / count) * 100)}%` }}>{bar.year}</span>
        ))}
      </div>
      {interactive && <p id={instructionId} className="tg-sr">{instruction}</p>}
    </div>
  )
}
