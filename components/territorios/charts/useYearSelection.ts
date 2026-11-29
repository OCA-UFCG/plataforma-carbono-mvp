'use client'

// How the visitor picks a year on the report's year-by-year charts (spec,
// "Charts"), shared by the bars (YearBarChart) and the lines (YearLineChart):
// hovering, focusing or clicking a year selects it; ← → Home End move the
// selection; leaving the chart hands the year back to the parent's default.
//
// The handlers sit on the chart's group, so the years stay plain images, and
// find the year an event happened on by its `data-index`. Only the selected
// year is in the Tab order (roving tabindex). While a year holds the focus,
// the focus and the selection stay one: the pointer moves the focus with it,
// and the mouse leaving does not reset the year the keyboard is on. A click
// selects without taking the focus, so the mouse alone never leaves a year
// focused: leaving the chart always gives back the default (handoff
// 19591:17345, "Ao sair com o mouse, volta ao ano padrão").

import {
  useRef,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type SyntheticEvent,
} from 'react'
import { isPlainKey, moveSelection } from '@/lib/territorios/chartScale'

export interface YearSelectionOptions {
  /** The chart's years, in order. */
  years:    number[]
  selected: number
  onSelect: (year: number) => void
  onLeave:  () => void
}

export function useYearSelection({ years, selected, onSelect, onLeave }: YearSelectionOptions) {
  const itemRefs = useRef<(HTMLElement | null)[]>([])
  const count = years.length
  const selectedAt = years.indexOf(selected)
  // The Tab enters on the selected year, or on the first when it is not drawn.
  const tabAt = selectedAt >= 0 ? selectedAt : 0

  /** The year an event happened on, by its index; null between years. */
  function yearAt(event: SyntheticEvent): number | null {
    const item = (event.target as HTMLElement).closest<HTMLElement>('[data-index]')
    const at = Number(item?.dataset.index)
    return item && Number.isInteger(at) && at >= 0 && at < count ? at : null
  }

  // Click and focus select the year they land on.
  function select(event: SyntheticEvent) {
    const at = yearAt(event)
    if (at !== null && years[at] !== selected) onSelect(years[at])
  }

  /** Whether a year of this chart holds the focus. */
  const holdsFocus = (group: HTMLElement) => group.contains(document.activeElement)

  // Hover selects a year; with the focus on another year, the focus moves
  // with it (and selects it), so the focused year is always the one in the
  // Tab order.
  function onMouseOver(event: MouseEvent<HTMLDivElement>) {
    const at = yearAt(event)
    if (at === null) return
    if (holdsFocus(event.currentTarget)) itemRefs.current[at]?.focus({ preventScroll: true })
    else if (years[at] !== selected) onSelect(years[at])
  }

  // Pressing a year does not focus it: hover and click select, and focus
  // stays the keyboard's.
  function onMouseDown(event: MouseEvent<HTMLDivElement>) {
    event.preventDefault()
  }

  // The mouse leaving gives the year back, unless the keyboard is on it.
  function onMouseLeave(event: MouseEvent<HTMLDivElement>) {
    if (!holdsFocus(event.currentTarget)) onLeave()
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const at = yearAt(event)
    if (at === null || !isPlainKey(event)) return
    const next = moveSelection(event.key, at, count)
    if (next === null) return
    event.preventDefault()
    onSelect(years[next])
    itemRefs.current[next]?.focus()
  }

  // Only when the focus leaves the years, not when it moves between them.
  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onLeave()
  }

  return {
    /** Index of the selected year; -1 when it is not drawn. */
    selectedAt,
    /** Index of the year in the Tab order. */
    tabAt,
    /** The ref of the year at `i`, which the keys and the pointer focus. */
    itemRef: (i: number) => (el: HTMLElement | null) => { itemRefs.current[i] = el },
    /** The handlers of the chart's group. */
    groupHandlers: {
      onKeyDown,
      onMouseDown,
      onMouseOver,
      onClick:  select,
      onFocus:  select,
      onBlur,
      onMouseLeave,
    },
  }
}
