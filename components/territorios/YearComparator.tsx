'use client'

// The controls of the land use year comparator over the story map (spec,
// "Land use year comparator"; Figma 19591:17345, "Comparador de anos
// (swipe)"): the vertical divider between the two years and a pill at each
// top corner with that side's year and its native vegetation. StoryMap draws
// the two maps under them and clips the right one at the divider.
//
// No frame draws the component, so its look is the map controls' own: the
// page's white, the 1 px borders of the legend card and the 36 px squares.

import { useId, type ChangeEvent, type KeyboardEvent, type PointerEvent } from 'react'
import { formatShare } from './charts/ChartFigure'
import { LAND_USE_SERIES_YEARS } from '@/config/territorios/story'
import { UI } from '@/config/territorios/storyScript'
import { isPlainKey } from '@/lib/territorios/chartScale'
import { comparatorKey, comparatorValueText, pointerPosition, type ComparatorSide } from '@/lib/territorios/comparator'

export type { ComparatorSide }

export interface YearComparatorProps {
  left:       number
  right:      number
  /** The divider's place, a percent of the panel's width from the left. */
  position:   number
  onPosition: (position: number) => void
  onChange:   (side: ComparatorSide, year: number) => void
  /** Native vegetation (0..100) per year; a year without one shows alone. */
  shares:     Record<number, number | null>
}

function YearPill({ side, year, share, onChange }: {
  side:     ComparatorSide
  year:     number
  share:    number | null
  onChange: (side: ComparatorSide, year: number) => void
}) {
  const shareId = useId()
  return (
    <div className={`territorios-mapa-ano territorios-mapa-ano--${side === 'left' ? 'esquerda' : 'direita'}`}>
      <select
        className="territorios-mapa-ano-select"
        value={year}
        aria-label={side === 'left' ? UI.comparatorLeft : UI.comparatorRight}
        aria-describedby={share === null ? undefined : shareId}
        onChange={(e: ChangeEvent<HTMLSelectElement>) => onChange(side, Number(e.target.value))}
      >
        {LAND_USE_SERIES_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
      </select>
      {share !== null && <span id={shareId} className="territorios-mapa-ano-parte">{UI.comparatorShare(formatShare(share))}</span>}
    </div>
  )
}

const shareOf = (shares: Record<number, number | null>, year: number) => {
  const share = shares[year]
  return typeof share === 'number' && Number.isFinite(share) ? share : null
}

export default function YearComparator({ left, right, position, onPosition, onChange, shares }: YearComparatorProps) {
  // The layer spans the panel, so its box is the one the pointer is measured against.
  const follow = (e: PointerEvent<HTMLDivElement>) => {
    const panel = e.currentTarget.parentElement?.getBoundingClientRect()
    const next = panel ? pointerPosition(e.clientX, panel) : null
    if (next !== null) onPosition(next)
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return
    // Kept from selecting the page's text while dragging; the divider takes
    // the focus as a click would give it.
    e.preventDefault()
    e.currentTarget.focus({ preventScroll: true })
    e.currentTarget.setPointerCapture(e.pointerId)
    follow(e)
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) follow(e)
  }

  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (!isPlainKey(e)) return
    const next = comparatorKey(e.key, e.shiftKey, position)
    if (next === null) return
    e.preventDefault()
    onPosition(next)
  }

  return (
    <div className="territorios-mapa-comparador">
      <div
        role="slider"
        className="territorios-mapa-divisor"
        aria-label={UI.comparatorDivider}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(position)}
        aria-valuetext={comparatorValueText(left, right, position)}
        tabIndex={0}
        style={{ left: `${position}%` }}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <span className="territorios-mapa-divisor-alca" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" focusable="false">
            <path d="M7.5 6 3.5 10l4 4M12.5 6l4 4-4 4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
      <YearPill side="left" year={left} share={shareOf(shares, left)} onChange={onChange} />
      <YearPill side="right" year={right} share={shareOf(shares, right)} onChange={onChange} />
    </div>
  )
}
