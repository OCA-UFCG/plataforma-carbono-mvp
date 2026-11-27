'use client'

// One bar per year that the visitor can inspect (spec, "Charts"; Figma
// 19591:12116 and 19591:13013): hovering, focusing or clicking a bar selects
// its year, which the parent shows in its summary above the chart, and the
// selected bar is outlined with a pointer over it. Rain uses it, and fire will.
//
// The bars are what a screen reader reads: a group named by the chart's
// heading and described by its keys, and one image per year, "1985: 1.618 mm,
// chuvoso". Only the selected bar is in the Tab order (roving tabindex);
// ← → Home End move the selection; leaving the chart hands the year back to
// the parent's default. While a bar holds the focus, the focus and the
// selection stay one: the pointer moves the focus with it, and the mouse
// leaving does not reset the year the keyboard is on. The axes repeat the
// bars' words and are hidden from it.

import {
  useId,
  useRef,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type SyntheticEvent,
} from 'react'
import { isPlainKey, moveSelection } from '@/lib/territorios/chartScale'
import { cssVars, outlineOf } from './ChartFigure'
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
  /** Hover, focus, click and the keys select a year. */
  onSelect:    (year: number) => void
  /** The mouse or the focus left the chart: the parent restores its default year. */
  onLeave:     () => void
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

/** A value's height on the axis, in percent, kept on the plot. */
function heightPct(value: number, top: number): number {
  if (!Number.isFinite(value) || !(top > 0)) return 0
  return round2(Math.min(Math.max(value / top, 0), 1) * 100)
}

export default function YearBarChart({
  bars, selected, onSelect, onLeave, ticks, formatTick, mean, instruction, labelledBy,
}: YearBarChartProps) {
  const instructionId = useId()
  const barRefs = useRef<(HTMLDivElement | null)[]>([])
  const top = ticks[ticks.length - 1] ?? 0
  const count = bars.length
  const selectedAt = bars.findIndex((b) => b.year === selected)
  // The Tab enters on the selected year, or on the first when it is not drawn.
  const tabAt = selectedAt >= 0 ? selectedAt : 0

  /** The bar an event happened on, by its index; null between bars. */
  function barAt(event: SyntheticEvent): number | null {
    const bar = (event.target as HTMLElement).closest<HTMLElement>('[data-index]')
    const at = Number(bar?.dataset.index)
    return bar && Number.isInteger(at) && at >= 0 && at < count ? at : null
  }

  // Click and focus select the bar they land on. They are handled on the
  // group, as the keys and the pointer are, so the bars stay plain images.
  function select(event: SyntheticEvent) {
    const at = barAt(event)
    if (at !== null && bars[at].year !== selected) onSelect(bars[at].year)
  }

  /** Whether a bar of this chart holds the focus. */
  const holdsFocus = (group: HTMLElement) => group.contains(document.activeElement)

  // Hover selects a bar; with the focus on another bar, the focus moves with
  // it (and selects it), so the focused bar is always the one in the Tab order.
  function onMouseOver(event: MouseEvent<HTMLDivElement>) {
    const at = barAt(event)
    if (at === null) return
    if (holdsFocus(event.currentTarget)) barRefs.current[at]?.focus({ preventScroll: true })
    else if (bars[at].year !== selected) onSelect(bars[at].year)
  }

  // The mouse leaving gives the year back, unless the keyboard is on it.
  function onMouseLeave(event: MouseEvent<HTMLDivElement>) {
    if (!holdsFocus(event.currentTarget)) onLeave()
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const at = barAt(event)
    if (at === null || !isPlainKey(event)) return
    const next = moveSelection(event.key, at, count)
    if (next === null) return
    event.preventDefault()
    onSelect(bars[next].year)
    barRefs.current[next]?.focus()
  }

  // Only when the focus leaves the bars, not when it moves between them.
  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onLeave()
  }

  return (
    <div className="tg-ybars">
      <div className="tg-ybars-axis" aria-hidden="true">
        {ticks.map((tick) => <span key={tick} style={{ bottom: `${heightPct(tick, top)}%` }}>{formatTick(tick)}</span>)}
      </div>
      <div className="tg-ybars-plot">
        {ticks.slice(1).map((tick) => (
          <span key={tick} className="tg-ybars-grid" style={{ bottom: `${heightPct(tick, top)}%` }} aria-hidden="true" />
        ))}
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the spec's pattern (Charts): a group of role=img bars with a roving tabindex, the keys and the pointer moving the selection */}
        <div
          role="group"
          aria-labelledby={labelledBy}
          aria-describedby={instructionId}
          className="tg-ybars-bars"
          onKeyDown={onKeyDown}
          onMouseOver={onMouseOver}
          onClick={select}
          onFocus={select}
          onBlur={onBlur}
          onMouseLeave={onMouseLeave}
        >
          {bars.map((bar, i) => {
            const isSelected = i === selectedAt
            const classes = ['tg-ybar', isSelected && 'tg-ybar--selected', bar.value === null && 'tg-ybar--empty']
            return (
              <div
                key={bar.year}
                ref={(el) => { barRefs.current[i] = el }}
                className={classes.filter(Boolean).join(' ')}
                style={cssVars({ '--h': `${bar.value === null ? 0 : heightPct(bar.value, top)}%` })}
                role="img"
                aria-label={bar.ariaLabel}
                tabIndex={i === tabAt ? 0 : -1}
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
      <p id={instructionId} className="tg-sr">{instruction}</p>
    </div>
  )
}
