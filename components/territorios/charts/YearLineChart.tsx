'use client'

// A share year by year on a fixed 0-100% axis, one line per region, that the
// visitor can inspect as the bars of YearBarChart (spec, "Charts"; Figma
// 19591:12316 and 19591:13217): hovering, focusing or clicking anywhere over
// a year selects it, which the parent shows in its summary above the chart,
// and the selected year gets a vertical rule with a dot on each line. Land
// use draws the territory's native vegetation against the Caatinga's, whose
// line is dashed and thinner, so the two differ by more than their color.
//
// The years the map draws, on the land use tab its comparator's two (Figma
// 19591:13217), are marked as well: a dashed rule, an open circle on the first
// line and the year over the plot.
//
// The years are what a screen reader reads: a group named by the chart's
// heading and described by its keys, and one image per year, "2025: Paraíba
// 57%, Caatinga 63%". The selection, the keys and the focus follow
// useYearSelection, shared with YearBarChart. The axes and the lines repeat
// those words and are hidden from it. Without onSelect, on an A4 sheet, the
// chart is a picture of its selected year: nothing to hover, press or tab to.

import { useId } from 'react'
import { useYearSelection } from './useYearSelection'
import '@/app/territorios-graficos.css'

export interface YearLinePoint {
  year:  number
  /** A share, 0..100; null for a year without data, which breaks the line. */
  value: number | null
}

export interface YearLine {
  /** The region's name: "Paraíba", "Caatinga". */
  label:   string
  /** At 3:1 or more on the surface. */
  color:   string
  /** The reference line: dashed, 2 px where the other is 3. */
  dashed?: boolean
  points:  YearLinePoint[]
}

export interface YearLineChartProps {
  /** All over the same years; the first line's years are the chart's. */
  lines:       YearLine[]
  /** The selected year. */
  selected:    number
  /** Hover, focus, click and the keys select a year; left out, the chart is static. */
  onSelect?:   (year: number) => void
  /** The mouse or the focus left the chart: the parent restores its default year. */
  onLeave?:    () => void
  /** How to use the keys, the group's description. */
  instruction: string
  /** Id of the chart's heading, the group's name ("Quanto a vegetação nativa mudou?"). */
  labelledBy?: string
  /** A year as a screen reader reads it: "2025: Paraíba 57%, Caatinga 63%". */
  yearLabel:   (year: number) => string
  /** Up to two years to mark, in any order: the years the map draws. Those off the chart are left out. */
  marks?:      readonly number[]
}

/** A line's value in a year; null where it has none, or none that is a number. */
export function valueIn(line: YearLine, year: number): number | null {
  const value = line.points.find((p) => p.year === year)?.value
  return value === undefined || value === null || !Number.isFinite(value) ? null : value
}

/** The fixed share axis: every quarter. */
const TICKS = [0, 25, 50, 75, 100]

const round2 = (n: number) => Math.round(n * 100) / 100

const noop = () => {}

/** A share kept on the axis. */
const onAxis = (value: number) => Math.min(Math.max(value, 0), 100)

/**
 * The line through the years with a value, in the plot's 0-100 box (y down);
 * a year without one breaks it.
 */
export function linePath(points: YearLinePoint[], first: number, span: number): string {
  const parts: string[] = []
  let pen = false
  for (const p of points) {
    if (p.value === null || !Number.isFinite(p.value)) { pen = false; continue }
    const x = round2(((p.year - first) / span) * 100)
    const y = round2(100 - onAxis(p.value))
    parts.push(`${pen ? 'L' : 'M'}${x} ${y}`)
    pen = true
  }
  return parts.join(' ')
}

/** A mark's label box, as wide as a year in Inter 11, and the gap kept between two. */
const MARK_LABEL_PX = 28
const MARK_GAP_PX = 4

/**
 * Where a mark's year label starts, as a CSS length over the plot. The earlier
 * year's ends at its rule and the later one's starts at it, as the frame draws
 * 1985 and 2025 from their rules inwards once kept on the plot; two close
 * years push each other apart rather than overlap. `earlier` is the earlier
 * mark's place, given for the later one.
 */
function markLabelLeft(xPct: number, earlier: number | null): string {
  if (earlier === null) return `max(0px, min(${xPct}% - ${MARK_LABEL_PX}px, 100% - ${2 * MARK_LABEL_PX + MARK_GAP_PX}px))`
  return `min(100% - ${MARK_LABEL_PX}px, max(${xPct}%, ${earlier}% + ${MARK_GAP_PX}px, ${MARK_LABEL_PX + MARK_GAP_PX}px))`
}

/**
 * A line's key in the summary and the legend, as thick as the line: 20 × 3,
 * or 20 × 2 for the dashed one. Solid either way, as the frames draw it.
 */
export function LineKey({ color, dashed }: { color: string; dashed?: boolean }) {
  return <span className={dashed ? 'tg-line-key tg-line-key--thin' : 'tg-line-key'} style={{ background: color }} aria-hidden="true" />
}

export default function YearLineChart({
  lines, selected, onSelect, onLeave, instruction, labelledBy, yearLabel, marks = [],
}: YearLineChartProps) {
  const instructionId = useId()
  const years = lines[0]?.points.map((p) => p.year) ?? []
  const first = years[0] ?? 0
  const last = years[years.length - 1] ?? first
  const span = Math.max(last - first, 1)
  const xPct = (year: number) => round2(((year - first) / span) * 100)
  const interactive = onSelect !== undefined
  const { selectedAt, tabAt, itemRef, groupHandlers } = useYearSelection({
    years, selected, onSelect: onSelect ?? noop, onLeave: onLeave ?? noop,
  })
  // In order and once each, so the earlier mark's label goes left of the later one's.
  const marked = [...new Set(marks)].filter((year) => years.includes(year)).sort((a, b) => a - b).slice(0, 2)
  const firstLine = lines[0]

  return (
    <div className="tg-ylines">
      <div className="tg-ylines-axis" aria-hidden="true">
        {TICKS.map((tick) => <span key={tick} style={{ bottom: `${tick}%` }}>{`${tick}%`}</span>)}
      </div>
      <div className="tg-ylines-plot">
        {TICKS.slice(1).map((tick) => (
          <span key={tick} className="tg-ylines-grid" style={{ bottom: `${tick}%` }} aria-hidden="true" />
        ))}
        <svg className="tg-ylines-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          {lines.map((line) => (
            <path
              key={line.label}
              className={line.dashed ? 'tg-ylines-path tg-ylines-path--dashed' : 'tg-ylines-path'}
              d={linePath(line.points, first, span)}
              stroke={line.color}
            />
          ))}
        </svg>
        {marked.length > 0 && (
          // Under the selected year's rule and dots; the summary's "No mapa" says it in words.
          <div className="tg-ylines-marks" aria-hidden="true">
            {marked.map((year) => {
              const value = firstLine ? valueIn(firstLine, year) : null
              return (
                <span key={year} className="tg-ylines-mark" style={{ left: `${xPct(year)}%` }}>
                  {value !== null && (
                    <span className="tg-ylines-mark-dot" style={{ bottom: `${round2(onAxis(value))}%`, borderColor: firstLine.color }} />
                  )}
                </span>
              )
            })}
            {marked.map((year, i) => (
              <span
                key={year}
                className={i === 0 ? 'tg-ylines-mark-label tg-ylines-mark-label--before' : 'tg-ylines-mark-label'}
                style={{ left: markLabelLeft(xPct(year), i === 0 ? null : xPct(marked[0])) }}
              >
                {year}
              </span>
            ))}
          </div>
        )}
        {/* The spec's pattern (Charts): a group of role=img years with a roving tabindex, the keys and the pointer moving the selection (useYearSelection). */}
        <div
          role="group"
          aria-labelledby={labelledBy}
          aria-describedby={interactive ? instructionId : undefined}
          className="tg-ylines-cols"
          {...(interactive ? groupHandlers : {})}
        >
          {years.map((year, i) => {
            const isSelected = i === selectedAt
            return (
              // A year's column, centred on its point and one year wide, so
              // the pointer selects it anywhere over the plot.
              <div
                key={year}
                ref={itemRef(i)}
                className={isSelected ? 'tg-yline tg-yline--selected' : 'tg-yline'}
                style={{ left: `${round2(((year - first - 0.5) / span) * 100)}%`, width: `${round2(100 / span)}%` }}
                role="img"
                aria-label={yearLabel(year)}
                tabIndex={interactive ? (i === tabAt ? 0 : -1) : undefined}
                data-index={i}
              >
                {isSelected && <span className="tg-yline-rule" />}
                {isSelected && lines.map((line) => {
                  const value = valueIn(line, year)
                  if (value === null) return null
                  return (
                    <span
                      key={line.label}
                      className={line.dashed ? 'tg-yline-dot tg-yline-dot--dashed' : 'tg-yline-dot'}
                      style={{ bottom: `${round2(onAxis(value))}%`, background: line.color }}
                    />
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
      <div className="tg-ylines-years" aria-hidden="true">
        {years.map((year) => year % 5 === 0 && <span key={year} style={{ left: `${xPct(year)}%` }}>{year}</span>)}
      </div>
      {interactive && <p id={instructionId} className="tg-sr">{instruction}</p>}
    </div>
  )
}
